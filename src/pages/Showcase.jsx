import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import ShowcaseCard from '../components/ShowcaseCard';
import { usePublicList } from '../lib/publicData';

/** Projects by students that the team has approved. */
const Showcase = () => {
  const { list, failed, reload } = usePublicList('showcase_list');
  return (
    <>
      <PageHeader title="Project showcase" region="programmes">
        <p>Finished work by our students, with the code and demos to try.</p>
        <Link to="/profile#showcase" className="btn btn-dark mt-6">Add your project</Link>
      </PageHeader>
      <div className="mx-auto max-w-[86rem] px-2 pt-3 sm:px-3">
        {!list && (failed
          ? <div role="alert" className="tile"><p className="text-lg font-semibold">The projects could not be loaded.</p><button type="button" className="link" onClick={reload}>Try again</button></div>
          : <p role="status" className="tile text-lg">Loading projects</p>)}
        {list?.length === 0 && (
          <div className="tile bg-surface">
            <h2 className="h2">Yours could be the first</h2>
            <p className="mt-3 max-w-xl text-lg">Sign in, open your profile and send a finished project to the team. It appears here once they approve it.</p>
          </div>
        )}
        <ul className="grid gap-3 empty:hidden md:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
          {list?.map((p) => <li key={p.id}><ShowcaseCard project={p} /></li>)}
        </ul>
      </div>
    </>
  );
};

export default Showcase;
