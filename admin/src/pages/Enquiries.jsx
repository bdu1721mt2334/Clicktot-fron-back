import ResourcePage from '../components/ResourcePage.jsx';
import Held from '../components/Held.jsx';
const STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'];
export default function Enquiries() {
  return <ResourcePage path="enquiries" title="Business enquiries" statuses={STATUSES} top={(reload) => <Held onChange={reload} />}
    columns={[{ key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'service', label: 'Service' }, { key: 'status', label: 'Status' }]}
    extraFilter={{ key: 'source', label: 'All sources', options: [['contact-page', 'Contact page'], ['expert-modal', 'Talk to experts']] }}
    fields={[['name', 'Name'], ['email', 'Email'], ['phone', 'Phone'], ['service', 'Service'], ['message', 'Message'], ['source', 'Source']]} />;
}
