export default function GridLegend() {
  return (
    <div className="legend">
      <span><i className="cell done">✓</i> Finished</span>
      <span><i className="cell doing">2</i> Working · questions answered</span>
      <span><i className="cell stuck">!</i> Stuck</span>
      <span><i className="cell unstarted" /> Not started</span>
    </div>
  );
}
