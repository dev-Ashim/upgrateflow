import { Download } from 'lucide-react';
import { useApp } from '../context/useApp';
import { fmtDateTime } from '../utils/dates';
import { num } from '../utils/format';
import { Empty, Panel } from './ui';

export default function ExportHistory() {
  const { db, exportLeads } = useApp();
  return (
    <Panel title="Export history" text="Downloading again uses the leads you have now" flush>
      {!db.exports.length ? <Empty title="No exports yet" text="Your downloads will be listed here." /> : <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Export</th><th className="r">Leads</th><th>Date</th><th>By</th><th /></tr></thead><tbody>
        {db.exports.map(e => <tr key={e.id}><td className="strong" title={e.name}>{e.name}</td><td className="r">{num(e.count)}</td><td>{fmtDateTime(e.at)}</td><td>{e.by}</td><td className="r"><button className="link" onClick={() => exportLeads(e)}><Download size={14} />Download again</button></td></tr>)}
      </tbody></table></div>}
    </Panel>
  );
}
