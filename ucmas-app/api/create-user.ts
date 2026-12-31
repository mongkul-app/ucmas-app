// Vercel serverless function (Node runtime), admin-only.
import { requireAdmin, loginNameToEmail, MAX_EMAIL_NAME_LENGTH } from './_admin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = await requireAdmin(req);
  if ('error' in auth) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }
  const { adminClient } = auth;

  const { name, password, level } = req.body || {};
  if (!name || !password || !level) {
    res.status(400).json({ error: 'name, password, and level are all required.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  if (typeof name !== 'string' || name.trim() === '') {
    res.status(400).json({ error: 'Please enter a name.' });
    return;
  }
  const loginName = name.trim().replace(/\s+/g, ' ');
  // The member signs in by typing this name, so it is what the account is keyed on.
  const email = loginNameToEmail(loginName);
  if (email.split('@')[0].length > MAX_EMAIL_NAME_LENGTH) {
    res.status(400).json({ error: 'This name is too long to use as a login name. Please shorten it.' });
    return;
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // the account is admin-vouched-for, so skip the confirmation email
    user_metadata: { full_name: loginName },
  });

  if (createError || !created?.user) {
    const alreadyUsed =
      (createError as any)?.code === 'email_exists' || /already.*(registered|exists)/i.test(createError?.message || '');
    if (alreadyUsed) {
      res.status(409).json({ error: 'Someone already uses this name to sign in. Add a number or a last name to make it different.' });
      return;
    }
    res.status(400).json({ error: createError?.message || 'Could not create the account.' });
    return;
  }

  const { error: upsertError } = await adminClient
    .from('profiles')
    .upsert({ id: created.user.id, name: loginName, current_level: level });

  if (upsertError) {
    res.status(500).json({ error: 'Account created, but the profile could not be saved.' });
    return;
  }

  res.status(200).json({ id: created.user.id, loginId: loginName });
}
