import { Link } from 'react-router-dom';
import { EmptyState } from '@/shared/ui';

export default function NotFoundPage() {
  return <EmptyState title="Page not found" hint="The page you are looking for does not exist." action={<Link to="/">Go to dashboard</Link>} />;
}
