import { environment } from '../../environments/environment';
import '../../studio/studio.css';

/**
 * Episode 8: book by asking an AI assistant. The service is also an MCP server, with the same
 * permissions as the app: the member connects their assistant once, signs in, and asks. Claude is
 * the worked example; any assistant that supports MCP connects to the same address.
 */
export default function AskClaude() {
  const mcp = `${environment.apiUrl}/mcp`;
  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">Book from your AI assistant</p>
        <h1>Ask your AI assistant to book your class</h1>
        <p className="studio-lead">
          The studio talks to AI assistants through MCP, the standard way they connect to apps. Connect yours once,
          sign in with your studio account, then just ask: it sees your classes and books only for you.
        </p>
      </header>

      <ol className="studio-steps">
        <li>
          <h2>Add the studio to your assistant</h2>
          <p>
            Add a custom MCP connector with the address <code className="studio-code">{mcp}</code>. In Claude: <strong>Plugins → Add → Add custom connector</strong> in the app, or Settings → Connectors →
            Add custom connector on <a href="https://claude.ai" target="_blank" rel="noopener noreferrer">claude.ai</a>.
            Change the name it suggests, <em>Ulabase MCP</em>, to <em>Yoga Studio</em>. Other assistants that support
            MCP, such as ChatGPT, Claude Code, Cursor or VS Code, take the same address.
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
    </div>
  );
}
