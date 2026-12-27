// An ordinary page: the top bar, then everything else. `wide` is for the teacher's dashboards.
import TopBar from './TopBar.jsx';

export default function Page({ crumbs, wide = false, children }) {
  return (
    <>
      <TopBar crumbs={crumbs} />
      <main className={wide ? 'page wide' : 'page'}>{children}</main>
    </>
  );
}
