export default function Home() {
  // Replace with your actual agent ID from the ElevenLabs dashboard
  const AGENT_ID = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID ?? 'YOUR_AGENT_ID_HERE';

  return (
    <>
      <main
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '2rem',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontSize: 'clamp(2rem, 6vw, 4rem)',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #ff4444, #ff8800)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '0.5rem',
          }}
        >
          Imposter Interviewer
        </h1>

        <p
          style={{
            fontSize: '1.2rem',
            color: '#888',
            marginBottom: '0.75rem',
            maxWidth: 480,
          }}
        >
          Real questions. Real pressure. Real preparation.
        </p>

        <p
          style={{
            fontSize: '1rem',
            color: '#555',
            fontStyle: 'italic',
            maxWidth: 480,
            lineHeight: 1.6,
            marginBottom: '2rem',
          }}
        >
          Click the chat icon and tell me what you are preparing for. I will find
          the questions that have stumped people before you.
        </p>

        <p style={{ fontSize: '0.85rem', color: '#333', marginTop: '2rem' }}>
          Powered by{' '}
          <a href="https://elevenlabs.io" style={{ color: '#555' }}>
            ElevenLabs
          </a>{' '}
          +{' '}
          <a href="https://firecrawl.dev" style={{ color: '#555' }}>
            Firecrawl
          </a>
        </p>
      </main>

      {/* ElevenLabs Conversational Agent Widget */}
      <elevenlabs-convai agent-id={AGENT_ID}></elevenlabs-convai>
      <script
        src="https://unpkg.com/@elevenlabs/convai-widget-embed"
        async
        type="text/javascript"
      ></script>
    </>
  );
}

// Tell TypeScript about the custom element
declare global {
  namespace JSX {
    interface IntrinsicElements {
      'elevenlabs-convai': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & { 'agent-id': string },
        HTMLElement
      >;
    }
  }
}
