interface MicRecorderProps {
  isRecording: boolean;
  disabled: boolean;
  onToggle: () => void;
}

export function MicRecorder({
  isRecording,
  disabled,
  onToggle,
}: MicRecorderProps) {
  return (
    <>
      <button
        className="button button-secondary"
        disabled={disabled}
        onClick={onToggle}
        type="button"
      >
        {isRecording ? 'Stop recording' : 'Record a voice note'}
      </button>
    </>
  );
}
