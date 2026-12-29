import type { TTimelineViewState } from "@/types/project";
import type { TrackType } from "@/types/timeline";
import {
	Happy01Icon,
	MusicNote03Icon,
	TextIcon,
	Video01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export const TRACK_COLORS: Record<TrackType, { background: string }> = {
	video: {
		background: "transparent",
	},
	text: {
		background: "bg-[#5F7A74]",
	},
	audio: {
		background: "bg-[#5E6F80]",
	},
	sticker: {
		background: "bg-[#8A7A5C]",
	},
} as const;

export const TRACK_HEIGHTS: Record<TrackType, number> = {
	video: 60,
	text: 34,
	audio: 46,
	sticker: 50,
} as const;

export const TRACK_GAP = 4;

export const TIMELINE_CONSTANTS = {
	PIXELS_PER_SECOND: 50,
	DEFAULT_ELEMENT_DURATION: 3,
	PADDING_TOP_PX: 0,
	ZOOM_MIN: 0.1,
	ZOOM_MAX: 100,
	ZOOM_BUTTON_FACTOR: 1.7,
	ZOOM_ANCHOR_PLAYHEAD_THRESHOLD: 0.15,
} as const;

export const DEFAULT_TIMELINE_VIEW_STATE: TTimelineViewState = {
	zoomLevel: 1,
	scrollLeft: 0,
	playheadTime: 0,
};

export const TRACK_ICONS: Record<TrackType, React.ReactNode> = {
	video: (
		<HugeiconsIcon icon={Video01Icon} className="text-muted-foreground size-4 shrink-0" />
	),
	text: (
		<HugeiconsIcon
			icon={TextIcon}
			className="text-muted-foreground size-4 shrink-0"
		/>
	),
	audio: (
		<HugeiconsIcon
			icon={MusicNote03Icon}
			className="text-muted-foreground size-4 shrink-0"
		/>
	),
	sticker: (
		<HugeiconsIcon
			icon={Happy01Icon}
			className="text-muted-foreground size-4 shrink-0"
		/>
	),
} as const;
