import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, SkipBack, SkipForward, Volume2, X, Settings2 } from 'lucide-react';

export interface WordReadAloudBarProps {
  isOpen: boolean;
  onClose: () => void;
  text: string;
}

export const WordReadAloudBar: React.FC<WordReadAloudBarProps> = ({
  isOpen,
  onClose,
  text
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState<number>(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
      if (v.length > 0 && !selectedVoice) {
        const en = v.find(item => item.lang.startsWith('en')) || v[0];
        setSelectedVoice(en.name);
      }
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }, [selectedVoice]);

  const speakText = (textToSpeak: string, speed: number = rate) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!textToSpeak.trim()) return;

    const utter = new SpeechSynthesisUtterance(textToSpeak);
    utter.rate = speed;
    if (selectedVoice) {
      const v = voices.find(item => item.name === selectedVoice);
      if (v) utter.voice = v;
    }
    utter.onend = () => setIsPlaying(false);
    utter.onerror = () => setIsPlaying(false);

    window.speechSynthesis.speak(utter);
    setIsPlaying(true);
  };

  useEffect(() => {
    if (isOpen && text) {
      speakText(text, rate);
    } else {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setIsPlaying(false);
    }
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const togglePlayPause = () => {
    if (!('speechSynthesis' in window)) return;
    if (isPlaying) {
      window.speechSynthesis.pause();
      setIsPlaying(false);
    } else {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setIsPlaying(true);
      } else {
        speakText(text, rate);
      }
    }
  };

  const handleStop = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    onClose();
  };

  const handleSpeedChange = (newRate: number) => {
    setRate(newRate);
    if (isPlaying) {
      speakText(text, newRate);
    }
  };

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: 4,
    border: 'none',
    background: 'transparent',
    color: '#334155',
    cursor: 'pointer',
    transition: 'background 0.15s'
  };

  return (
    <div
      className="word-read-aloud-bar"
      style={{
        position: 'fixed',
        top: 92,
        right: 28,
        zIndex: 1100,
        display: 'flex',
        alignItems: 'center',
        padding: '5px 8px',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        border: '1px solid rgba(203, 213, 225, 0.9)',
        borderRadius: 8,
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.04)',
        gap: 4
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingRight: 6, borderRight: '1px solid #e2e8f0' }}>
        <div style={{ width: 22, height: 22, borderRadius: 4, backgroundColor: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Volume2 size={13} color="#0f6cbd" />
        </div>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#1e293b' }}>Read Aloud</span>
        {isPlaying && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 2, height: 12 }}>
            <span style={{ width: 2.5, height: 8, backgroundColor: '#0f6cbd', borderRadius: 1, animation: 'soundWave 0.8s ease-in-out infinite alternate' }} />
            <span style={{ width: 2.5, height: 12, backgroundColor: '#0f6cbd', borderRadius: 1, animation: 'soundWave 0.8s ease-in-out 0.2s infinite alternate' }} />
            <span style={{ width: 2.5, height: 6, backgroundColor: '#0f6cbd', borderRadius: 1, animation: 'soundWave 0.8s ease-in-out 0.4s infinite alternate' }} />
          </span>
        )}
      </div>

      <style>{`
        @keyframes soundWave {
          0% { height: 4px; }
          100% { height: 14px; }
        }
        .word-read-aloud-bar button:hover {
          background-color: #f1f5f9;
        }
      `}</style>

      {/* Rewind (Start Over) */}
      <button
        style={btnStyle}
        title="Start Over"
        onClick={() => speakText(text, rate)}
      >
        <SkipBack size={14} />
      </button>

      {/* Play / Pause */}
      <button
        style={{
          ...btnStyle,
          backgroundColor: '#0f6cbd',
          color: '#fff',
          borderRadius: 6
        }}
        title={isPlaying ? 'Pause' : 'Play'}
        onClick={togglePlayPause}
      >
        {isPlaying ? <Pause size={14} color="#fff" /> : <Play size={14} color="#fff" />}
      </button>

      {/* Stop */}
      <button
        style={btnStyle}
        title="Stop"
        onClick={() => {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          setIsPlaying(false);
        }}
      >
        <Square size={13} />
      </button>

      {/* Speed Selector Toggle */}
      <div style={{ position: 'relative' }}>
        <button
          style={{
            ...btnStyle,
            width: 'auto',
            padding: '0 6px',
            fontSize: 11,
            fontWeight: 700,
            color: '#0f6cbd'
          }}
          title="Reading Speed"
          onClick={() => setShowSettings(!showSettings)}
        >
          {rate}x
        </button>

        {showSettings && (
          <div
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: 6,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
              padding: 8,
              minWidth: 150,
              zIndex: 1101
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 6 }}>Speed</div>
            <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
              {[0.75, 1.0, 1.25, 1.5, 2.0].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    handleSpeedChange(s);
                    setShowSettings(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '3px 0',
                    border: '1px solid',
                    borderColor: rate === s ? '#0f6cbd' : '#cbd5e1',
                    borderRadius: 4,
                    background: rate === s ? '#eff6ff' : '#fff',
                    color: rate === s ? '#0f6cbd' : '#334155',
                    fontSize: 10.5,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {s}x
                </button>
              ))}
            </div>

            {voices.length > 0 && (
              <>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>Voice</div>
                <select
                  value={selectedVoice}
                  onChange={(e) => {
                    setSelectedVoice(e.target.value);
                    if (isPlaying) speakText(text, rate);
                  }}
                  style={{
                    width: '100%',
                    padding: '4px 6px',
                    fontSize: 11,
                    border: '1px solid #cbd5e1',
                    borderRadius: 4,
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                >
                  {voices.slice(0, 12).map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name.slice(0, 24)} ({v.lang})
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}
      </div>

      <div style={{ width: 1, height: 16, backgroundColor: '#e2e8f0', margin: '0 2px' }} />

      {/* Close button */}
      <button
        style={btnStyle}
        title="Close Read Aloud"
        onClick={handleStop}
      >
        <X size={14} color="#64748b" />
      </button>
    </div>
  );
};
