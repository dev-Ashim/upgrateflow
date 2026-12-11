export default function TransferPill({ lead }) {
  const t = lead.transfer;
  return t
    ? <span className="pill t-success" title={`${t.method === 'api' ? 'Sent by API to' : 'Transferred by'} ${t.to}`}>Transferred</span>
    : <span className="pill t-warning" title="Not transferred yet">Pending</span>;
}
