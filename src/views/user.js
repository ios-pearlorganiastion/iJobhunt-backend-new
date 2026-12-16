exports.publicUser = u => ({ id: u._id, name: u.name, email: u.email, mobile: u.mobile, role: u.role, status: u.status, isEmailVerified: u.isEmailVerified ?? Boolean(u.verified) });
