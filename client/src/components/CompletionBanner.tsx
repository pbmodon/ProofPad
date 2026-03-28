interface CompletionBannerProps {
  isComplete: boolean;
}

export function CompletionBanner({ isComplete }: CompletionBannerProps) {
  if (!isComplete) return null;

  return (
    <div
      style={{
        padding: '16px 24px',
        backgroundColor: '#ecfdf5',
        border: '2px solid #10b981',
        borderRadius: '8px',
        textAlign: 'center',
        margin: '16px',
      }}
    >
      <div style={{ fontSize: '24px', fontWeight: 700, color: '#065f46' }}>
        Proof Complete!
      </div>
      <div style={{ fontSize: '14px', color: '#047857', marginTop: '4px' }}>
        All goals have been resolved. Well done!
      </div>
    </div>
  );
}
