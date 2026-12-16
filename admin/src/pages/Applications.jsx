import ResourcePage from '../components/ResourcePage.jsx';
const STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];
const ROLES = [['web-developer', 'Web Developer'], ['brand-ui-designer', 'Brand & UI/UX Designer'], ['performance-ads-strategist', 'Performance Marketing'], ['seo-growth-lead', 'SEO & Growth Lead'], ['social-content-strategist', 'Social & Content']];
export default function Applications() {
  return <ResourcePage path="applications" title="Career applications" statuses={STATUSES} resume
    columns={[{ key: 'fullName', label: 'Candidate' }, { key: 'roleTitle', label: 'Role' }, { key: 'experience', label: 'Exp.' }, { key: 'status', label: 'Status' }]}
    extraFilter={{ key: 'roleSlug', label: 'All roles', options: ROLES }}
    fields={[['roleTitle', 'Role'], ['email', 'Email'], ['phone', 'Phone'], ['location', 'City'], ['experience', 'Experience'], ['portfolioUrl', 'Portfolio'], ['coverNote', 'Note']]} />;
}
