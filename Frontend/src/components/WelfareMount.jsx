import useWelfareCheck from '../hooks/useWelfareCheck';
import WelfareCheckModal from './WelfareCheckModal';

/**
 * Mounts the welfare check flow at the app root — inside <BrowserRouter>
 * but outside <Routes>. Fires on EVERY route, including:
 *   - home, dashboard, pending (any Layout-wrapped page)
 *   - signin, signup, blocked (top-level routes outside Layout)
 *   - 404 / unknown routes
 *
 * Safe for guests: the poll silently 401s, no modal, no errors.
 */
export default function WelfareMount() {
  const { request, capturing, error, capture } = useWelfareCheck();
  return (
    <WelfareCheckModal
      request={request}
      capturing={capturing}
      error={error}
      onCapture={capture}
      onDismiss={() => capture(false)}
    />
  );
}