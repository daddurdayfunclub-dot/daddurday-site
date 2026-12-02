// src/lib/roles.js
// Owner > Admin > Chief > Member. The database enforces every rule;
// these helpers only decide what to show.

export const ROLES = ['member', 'chief', 'admin', 'owner']

export const ROLE_INFO = {
  member: { label: 'Member', desc: 'Regular member' },
  chief: { label: 'Chief', desc: 'Creates and runs their own events; blog posts and guides need approval' },
  admin: { label: 'Admin', desc: 'Everything except changing roles' },
  owner: { label: 'Owner', desc: 'Everything, including assigning roles' }
}

export const roleOf = member => member?.role || 'member'
export const isOwner = member => roleOf(member) === 'owner'
export const isAdminLevel = member => ['admin', 'owner'].includes(roleOf(member))
export const isChief = member => roleOf(member) === 'chief'
export const isStaff = member => ['chief', 'admin', 'owner'].includes(roleOf(member))
