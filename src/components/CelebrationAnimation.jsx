import { useEffect, useState } from 'react';

export function CelebrationAnimation({ onClose }) {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // Auto-close after 5 seconds
    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(onClose, 500); // Allow fade-out animation
    }, 5000);

    return () => clearTimeout(timer);
  }, [onClose]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 animate-gradient">
      {/* Confetti-like elements */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(50)].map((_, i) => (
          <div
            key={i}
            className="absolute animate-confetti"
            style={{
              left: `${Math.random() * 100}%`,
              top: `-${Math.random() * 20}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${2 + Math.random() * 3}s`,
            }}
          >
            <div
              className="w-3 h-3 rounded-full"
              style={{
                backgroundColor: [
                  '#FFD700',
                  '#FF6B6B',
                  '#4ECDC4',
                  '#45B7D1',
                  '#FFA07A',
                  '#98D8C8',
                ][Math.floor(Math.random() * 6)],
              }}
            />
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="relative z-10 text-center px-6 animate-bounce-in">
        <div className="mb-8">
          <div className="text-9xl mb-4 animate-pulse">🎉</div>
          <h1 className="text-5xl sm:text-6xl font-bold text-white mb-4 drop-shadow-lg">
            Amazing!
          </h1>
          <p className="text-2xl sm:text-3xl text-white/90 font-semibold mb-6">
            You completed all 3 actions!
          </p>
          <div className="flex gap-4 justify-center text-6xl animate-float">
            <span>⭐</span>
            <span>✨</span>
            <span>🌟</span>
          </div>
        </div>

        <button
          onClick={() => {
            setShow(false);
            setTimeout(onClose, 500);
          }}
          className="bg-white text-indigo-600 px-8 py-4 rounded-full font-bold text-lg shadow-xl hover:scale-110 transition-transform"
        >
          Continue
        </button>
      </div>

      <style jsx>{`
        @keyframes confetti {
          0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }

        @keyframes bounce-in {
          0% {
            transform: scale(0);
            opacity: 0;
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-20px);
          }
        }

        @keyframes gradient {
          0% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
          100% {
            background-position: 0% 50%;
          }
        }

        .animate-confetti {
          animation: confetti linear forwards;
        }

        .animate-bounce-in {
          animation: bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        }

        .animate-float {
          animation: float 2s ease-in-out infinite;
        }

        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </div>
  );
}
