import { t } from "../i18n";
interface YoutubePlayer {
    getCurrentTime(): number;
    getDuration(): number;
    getVideoData?(): { title?: string };
    destroy(): void;
}

interface YoutubeApi {
    Player: new (frame: HTMLIFrameElement, options: {
        events: { onStateChange: (event: { data: number }) => void; onError: () => void };
    }) => YoutubePlayer;
}

const youtube = window as Window & { YT?: YoutubeApi; onYouTubeIframeAPIReady?: () => void };
let ready: Promise<YoutubeApi> | undefined;

export const loadYoutube = (): Promise<YoutubeApi> => {
    if (youtube.YT?.Player) return Promise.resolve(youtube.YT);
    if (ready) return ready;
    ready = new Promise<YoutubeApi>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        youtube.onYouTubeIframeAPIReady = () => {
            if (youtube.YT?.Player) resolve(youtube.YT);
        };
        script.addEventListener('error', () => {
            script.remove();
            ready = undefined;
            reject(new Error(t("The YouTube player did not load.")));
        }, { once: true });
        document.head.appendChild(script);
    });
    return ready;
};

export type { YoutubePlayer };
