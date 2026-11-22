import { Play } from 'lucide-react';
import type { YouTubeVideo } from '../../../../types/domain';

interface YouTubeVideosSectionProps {
  videos: YouTubeVideo[];
  onVideoOpen: () => void;
}

export function YouTubeVideosSection({ videos, onVideoOpen }: YouTubeVideosSectionProps) {
  const hasVideos = videos && videos.length > 0;

  return (
    <div id="vault-section-youtube" className="vault-section-card vault-section-anchor">
      <div className="vault-section-header">
        <div className="vault-section-index">
          <Play size={18} fill="currentColor" />
        </div>
        <div>
          <p className="vault-section-eyebrow">Video Explanations</p>
          <h2>Recommended Tutorials</h2>
        </div>
      </div>

      {!hasVideos ? (
        <div className="vault-empty-panel">
          <h3>Video recommendations pending</h3>
          <p>Imported problems will show AI-selected tutorial links here after analysis. For now, use the source problem link and your saved solution.</p>
        </div>
      ) : (
      <div className="vault-youtube-grid">
        {videos.map((video) => (
          <a
            key={video.id}
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="vault-youtube-card"
            onClick={onVideoOpen}
          >
            <div className="vault-youtube-thumb">
              <img src={video.thumbnailUrl} alt={video.title} />
              <div className="vault-youtube-overlay">
                <Play size={32} fill="white" />
              </div>
            </div>
            <div className="vault-youtube-info">
              <h4 className="vault-youtube-title">{video.title}</h4>
              <p className="vault-youtube-channel">{video.channelName}</p>
            </div>
          </a>
        ))}
      </div>
      )}
    </div>
  );
}
