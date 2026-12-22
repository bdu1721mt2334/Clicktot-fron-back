import { useEffect, useState } from 'react';
import ResourcePage from '../components/ResourcePage.jsx';
import { api } from '../api';
const STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];
const ROLES = [['web-developer', 'Web Developer'], ['brand-ui-designer', 'Brand & UI/UX Designer'], ['performance-ads-strategist', 'Performance Marketing'], ['seo-growth-lead', 'SEO & Growth Lead'], ['social-content-strategist', 'Social & Content']];
export default function Applications() {
  // the role filter lists the saved job openings (Job openings page); the fixed list is only a fallback
  const [roles, setRoles] = useState(ROLES);
  useEffect(() => { api('/jobs').then((d) => d.jobs?.length && setRoles(d.jobs.map((j) => [j.slug, j.title]))).catch(() => {}); }, []);
  return <ResourcePage path="applications" title="Career applications" statuses={STATUSES} resume
    columns={[{ key: 'fullName', label: 'Candidate' }, { key: 'roleTitle', label: 'Role' }, { key: 'experience', label: 'Exp.' }, { key: 'status', label: 'Status' }]}
    extraFilter={{ key: 'roleSlug', label: 'All roles', options: roles }}
    fields={[['roleTitle', 'Role'], ['email', 'Email'], ['phone', 'Phone'], ['location', 'City'], ['experience', 'Experience'], ['portfolioUrl', 'Portfolio'], ['coverNote', 'Note']]} />;
}
