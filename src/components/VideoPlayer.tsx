import { useState, useRef, useEffect } from "react";
import { X, Pause, Play, Maximize2, Minimize2 } from "lucide-react";
import Hls, { type AudioTrack } from "hls.js";
import { analytics } from "@/firebase";
import { logEvent } from "firebase/analytics";

interface VideoPlayerProps {
  src: string;
  title?: string;
  isOpen: boolean;
  onClose: () => void;
}

const VideoPlayer = ({ src, title, isOpen, onClose }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [embedSrc, setEmbedSrc] = useState("");
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [isMaximized, setIsMaximized] = useState(false);
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState(-1);
  const [subtitleTracks, setSubtitleTracks] = useState<Array<{ language: string; label: string; url: string }>>([]);
  const [streamVariants, setStreamVariants] = useState<Array<{ language: string; label: string; url: string }>>([]);
  const [activeStreamUrl, setActiveStreamUrl] = useState("");
  const [selectedStreamVariant, setSelectedStreamVariant] = useState(0);
  const [licensedUnavailable, setLicensedUnavailable] = useState(false);
  const hlsRef = useRef<Hls | null>(null);

  // Les contenus films/séries utilisent un identifiant interne et un catalogue de flux autorisés.
  const licensedMatch = src.match(/^licensed:\/\/(movie|tv)\/(\d+)(?:\/(\d+)\/(\d+))?$/);
  const isLicensed = Boolean(licensedMatch);
  const isIframeSrc = !isLicensed && /youtube\.com|youtu\.be/.test(src);
  const isTV = licensedMatch?.[1] === "tv";

  useEffect(() => {
    if (!isOpen) {
      setSeason(1); setEpisode(1); setIsMaximized(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true); setHasError(false); setLicensedUnavailable(false);
    setAudioTracks([]); setSubtitleTracks([]); setStreamVariants([]); setSelectedAudioTrack(-1); setActiveStreamUrl("");

    if (analytics) {
      logEvent(analytics, "select_content", {
        content_type: isTV ? "tv_show" : "movie", content_id: src,
        item_name: title || "Unknown Content",
      });
    }

    const loadCatalogEntry = async () => {
      if (!licensedMatch) {
        setActiveStreamUrl(src);
        return;
      }
      try {
        const [, kind, id, seasonNo, episodeNo] = licensedMatch;
        const response = await fetch("/streams.json", { cache: "no-store" });
        if (!response.ok) throw new Error("Catalogue vidéo indisponible");
        const catalogue = await response.json();
        const key = kind === "tv" ? `${id}:${seasonNo || 1}:${episodeNo || 1}` : id;
        const entry = kind === "tv" ? catalogue.episodes?.[key] : catalogue.movies?.[key];
        const variants = (entry?.tracks || []).filter((track: any) => track.url && track.language);
        if (!variants.length) {
          if (!cancelled) { setLicensedUnavailable(true); setIsLoading(false); }
          return;
        }
        const preferredIndex = Math.max(0, variants.findIndex((track: any) => track.language === "fr"));
        if (!cancelled) {
          setStreamVariants(variants);
          setSubtitleTracks(entry.subtitles || []);
          setSelectedStreamVariant(preferredIndex);
          setActiveStreamUrl(variants[preferredIndex].url);
        }
      } catch (error) {
        console.error("Erreur catalogue autorisé:", error);
        if (!cancelled) { setLicensedUnavailable(true); setIsLoading(false); }
      }
    };
    void loadCatalogEntry();
    return () => { cancelled = true; };
  }, [src, isOpen, isTV, title]);

  useEffect(() => {
    if (!isOpen || !activeStreamUrl) return;
    let cancelled = false;
    let hls: Hls | null = null;
    const video = videoRef.current;
    setIsLoading(true); setHasError(false);
    if (isIframeSrc) {
      const youtubeMatch = activeStreamUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/);
      setEmbedSrc(youtubeMatch ? `https://www.youtube.com/embed/${youtubeMatch[1]}?autoplay=1` : activeStreamUrl);
      setIsLoading(false);
      return;
    }
    if (!video) return;
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = activeStreamUrl;
      video.oncanplay = () => { if (!cancelled) setIsLoading(false); };
      video.onerror = () => { if (!cancelled) { setHasError(true); setIsLoading(false); } };
    } else if (Hls.isSupported()) {
      hls = new Hls(); hlsRef.current = hls;
      hls.loadSource(activeStreamUrl); hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { if (!cancelled) setIsLoading(false); });
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
        if (!cancelled) setAudioTracks(data.audioTracks || []);
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && !cancelled) { setHasError(true); setIsLoading(false); }
      });
    } else {
      setHasError(true); setIsLoading(false);
    }
    return () => { cancelled = true; hls?.destroy(); hlsRef.current = null; };
  }, [activeStreamUrl, isOpen, isIframeSrc]);

  const changeStreamVariant = (value: string) => {
    const index = Number(value);
    if (!streamVariants[index]) return;
    setSelectedStreamVariant(index);
    setActiveStreamUrl(streamVariants[index].url);
  };

  const changeAudioTrack = (value: string) => {
    const index = Number(value);
    setSelectedAudioTrack(index);
    if (hlsRef.current) hlsRef.current.audioTrack = index;
  };

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play();
      setIsPlaying(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={`fixed inset-0 z-50 bg-black bg-opacity-80 flex items-center justify-center transition-all duration-300 ${isMaximized ? "p-0" : "p-4"}`}>
      <div className={`relative bg-black transition-all duration-300 overflow-hidden ${
        isMaximized 
          ? "w-full h-full max-w-none rounded-none" 
          : "w-full max-w-4xl aspect-video rounded-lg"
      }`}>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-lg">
            Loading stream...
          </div>
        )}

        {licensedUnavailable && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white text-center p-6 gap-3">
            <p className="text-lg font-semibold">Vidéo non disponible pour le moment</p>
            <p className="text-sm text-white/70">Aucun flux autorisé n’a été configuré pour ce titre. L’équipe KASVORA doit ajouter une source dont elle possède les droits de diffusion.</p>
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 flex items-center justify-center text-red-500 text-center p-4">
            ⚠️ Failed to load stream. This could be a CORS or unsupported format issue.
          </div>
        )}

        {streamVariants.length > 1 && !hasError && (
          <div className="absolute top-4 left-4 z-50">
            <label className="sr-only" htmlFor="stream-language">Langue</label>
            <select id="stream-language" value={selectedStreamVariant} onChange={(e) => changeStreamVariant(e.target.value)} className="bg-black/80 text-white px-3 py-2 rounded border border-white/20 text-sm">
              {streamVariants.map((track, index) => <option key={`${track.language}-${index}`} value={index}>{track.label || track.language}</option>)}
            </select>
          </div>
        )}

        {audioTracks.length > 0 && !hasError && (
          <div className="absolute top-16 left-4 z-50">
            <label className="sr-only" htmlFor="audio-track">Langue audio</label>
            <select id="audio-track" value={selectedAudioTrack} onChange={(e) => changeAudioTrack(e.target.value)} className="bg-black/80 text-white px-3 py-2 rounded border border-white/20 text-sm">
              {audioTracks.map((track, index) => <option key={`${track.lang}-${index}`} value={index}>{track.name || (track.lang === "fr" ? "Français (VF)" : track.lang === "en" ? "Anglais (VO)" : track.lang || `Audio ${index + 1}`)}</option>)}
            </select>
          </div>
        )}

        {subtitleTracks.length > 0 && !hasError && (
          <div className="absolute top-4 right-28 z-50">
            <label className="sr-only" htmlFor="subtitle-track">Sous-titres</label>
            <select id="subtitle-track" defaultValue="" onChange={(e) => {
              videoRef.current?.querySelectorAll("track[data-streamit]").forEach((node) => node.remove());
              if (!e.target.value || !videoRef.current) return;
              const selected = subtitleTracks[Number(e.target.value)];
              const track = document.createElement("track"); track.kind = "subtitles"; track.label = selected.label; track.srclang = selected.language; track.src = selected.url; track.default = true; track.dataset.streamit = "true";
              videoRef.current.appendChild(track);
            }} className="bg-black/80 text-white px-3 py-2 rounded border border-white/20 text-sm">
              <option value="">Sous-titres désactivés</option>
              {subtitleTracks.map((track, index) => <option key={`${track.language}-${index}`} value={index}>{track.label}</option>)}
            </select>
          </div>
        )}

        {isTV && !hasError && !isLicensed && (
          <div className="absolute top-4 left-4 z-50 flex gap-2">
            <select 
              value={season} 
              onChange={(e) => setSeason(Number(e.target.value))}
              className="bg-black/80 text-white px-3 py-1.5 rounded border border-white/20 focus:outline-none focus:border-primary text-sm backdrop-blur-sm"
            >
              {[...Array(20)].map((_, i) => (
                <option key={i+1} value={i+1}>Season {i+1}</option>
              ))}
            </select>
            <select 
              value={episode} 
              onChange={(e) => setEpisode(Number(e.target.value))}
              className="bg-black/80 text-white px-3 py-1.5 rounded border border-white/20 focus:outline-none focus:border-primary text-sm backdrop-blur-sm"
            >
              {[...Array(50)].map((_, i) => (
                <option key={i+1} value={i+1}>Episode {i+1}</option>
              ))}
            </select>
          </div>
        )}

        {!hasError && !licensedUnavailable && isIframeSrc && (
          <iframe
            src={embedSrc}
            title="Embedded Stream"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-none"
          />
        )}

        {!hasError && !licensedUnavailable && !isIframeSrc && (
          <video
            ref={videoRef}
            controls={false}
            className="w-full h-full object-contain"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        )}

        {/* Play / Pause Button */}
        {!hasError && !licensedUnavailable && !isIframeSrc && (
          <button
            onClick={handlePlayPause}
            className="absolute bottom-4 left-4 bg-black bg-opacity-60 text-white p-2 rounded-full"
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
          </button>
        )}

        {/* Maximize Button */}
        <button
          onClick={() => setIsMaximized(!isMaximized)}
          className="absolute top-4 right-16 bg-black bg-opacity-60 text-white p-2 rounded-full hover:bg-opacity-80 transition-colors"
          title={isMaximized ? "Minimize Player" : "Maximize Player"}
        >
          {isMaximized ? <Minimize2 size={24} /> : <Maximize2 size={24} />}
        </button>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 bg-black bg-opacity-60 text-white p-2 rounded-full hover:bg-opacity-80 transition-colors"
        >
          <X size={24} />
        </button>
      </div>
    </div>
  );
};

export default VideoPlayer;
