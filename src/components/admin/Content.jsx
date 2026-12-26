import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SCHEMAS } from '../../lib/contentSchema';
import Editor from './Editor';
import { Title } from './ui';

const parts = Object.entries(SCHEMAS).filter(([id]) => id !== 'schedule'); // the calendar has its own page

const Content = () => {
  const { id } = useParams();
  const part = parts.find(([key]) => key === id)?.[1];
  if (part) {
    return (
      <>
        <Link to="/admin/content" className="link"><ArrowLeft size={18} /> Website</Link>
        <Title about={part.about}>{part.label}</Title>
        <Editor key={id} id={id} />
      </>
    );
  }
  return (
    <>
      <Title about="Change what the site shows. Publishing takes effect straight away and every version is kept, so you can go back.">Website</Title>
      <ul className="grid gap-x-10 md:grid-cols-2">
        {parts.map(([key, s]) => (
          <li key={key} className="border-t border-line">
            <Link to={`/admin/content/${key}`} className="group flex h-full items-center justify-between gap-4 py-4">
              <span><span className="block text-lg font-semibold underline-offset-4 group-hover:underline">{s.label}</span><span className="text-muted">{s.about}</span></span>
              <ArrowRight className="shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
};

export default Content;
