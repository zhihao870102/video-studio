import type { MediaAsset, MediaType } from "@/types/assets";

export const SUPPORTS_AUDIO: readonly MediaType[] = ["audio", "video"];

export function mediaSupportsAudio({
	media,
}: {
	media: MediaAsset | null | undefined;
}): boolean {
	if (!media) return false;
	return SUPPORTS_AUDIO.includes(media.type);
}

export const getMediaTypeFromFile = ({
	file,
}: {
	file: File;
}): MediaType | null => {
	const { type } = file;

	if (type.startsWith("image/")) {
		return "image";
	}
	if (type.startsWith("video/")) {
		return "video";
	}
	if (type.startsWith("audio/")) {
		return "audio";
	}

	// 有些系統不給檔案類型，改看副檔名
	const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
	if (["mp4", "mov", "m4v", "webm", "mkv", "ts"].includes(ext)) return "video";
	if (["mp3", "m4a", "wav", "aac", "ogg", "flac", "opus"].includes(ext)) return "audio";
	if (["jpg", "jpeg", "png", "webp", "gif", "heic"].includes(ext)) return "image";
	return null;
};
