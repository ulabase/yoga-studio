import { environment } from '../../environments/environment';
import '../../studio/studio.css';

/**
 * Episode 8: book by asking Claude. The service is also an MCP server, with the same permissions as
 * the app: the member connects Claude to it once, signs in, and asks.
 */
export default function AskClaude() {
  const mcp = `${environment.apiUrl}/mcp`;
  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">Book from Claude</p>
        <h1>Ask Claude to book your class</h1>
        <p className="studio-lead">
          The studio also talks to AI assistants. Connect Claude once, sign in with your studio account, and then
          just ask: Claude sees the same classes you see here, and can book only for you.
        </p>
      </header>

      <ol className="studio-steps">
        <li>
          <h2>Add the studio to Claude</h2>
          <p>
            In the Claude app: <strong>Plugins → Add → Add custom connector</strong> (on{' '}
            <a href="https://claude.ai" target="_blank" rel="noopener noreferrer">claude.ai</a>: Settings → Connectors →
            Add custom connector). Paste this address: <code className="studio-code">{mcp}</code>, then change the
            name Claude suggests, <em>Ulabase MCP</em>, to <em>Yoga Studio</em>.
          </p>
        </li>
        <li>
          <h2>Sign in</h2>
          <p>
            Press <strong>Connect</strong>. A sign-in page of the studio opens: use the same email and password as in
            this app.
          </p>
        </li>
        <li>
          <h2>Ask</h2>
          <p>
            In a new chat, try <code className="studio-code">Book me on Thursday's yoga class.</code> or{' '}
            <code className="studio-code">Which of my classes are booked this week?</code> Your booking appears in{' '}
            <em>My bookings</em>, and the free spots change for everyone.
          </p>
        </li>
      </ol>

      <p className="studio-note">
        Other assistants that support MCP, such as Claude Code, Cursor or VS Code, connect to the same address.
      </p>
    </div>
  );
}
