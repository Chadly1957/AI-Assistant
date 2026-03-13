import React from 'react';

interface Props {
  url: string;
}

export default function VideoPlayer({ url }: Props) {
  return (
    <div className="video-player-wrapper">
      <video controls autoPlay loop playsInline className="video-player">
        <source src={url} />
        Your browser does not support the video element.
      </video>
      <div className="video-actions">
        <a href={url} download className="btn-secondary">⬇ Download Video</a>
      </div>
    </div>
  );
}
