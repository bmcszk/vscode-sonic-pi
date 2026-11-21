// The statusbar tempo item's label. Two pushes carry a tempo: /link-bpm is the engine's
// Link timeline tempo, /use-bpm the tempo the last run held. A /link-num-peers push is
// Link's peer count. With no tempo push the label is undefined, so the item stays hidden:
// a bpm the daemon never reported is never displayed.
// ONE tempo, the user's rule: the file's tempo wins (that is what the playing code
// follows); Link's tempo is shown only when the file reported none. The set command
// stays a Link-tempo set (there is no wire verb that retunes numeric use_bpm loops) -
// the tooltip on the item carries that fact.
export type TempoData = { linkBpm?: number; sessionBpm?: number; peers?: number }

export const formatTempoLabel = (data: TempoData): string | undefined => {
	const { linkBpm, sessionBpm, peers } = data
	const parts: string[] = []

	// One value: the session/file tempo when the run reported one, else Link's.
	const bpm = sessionBpm ?? linkBpm
	if (bpm !== undefined) {
		parts.push('$(watch) ' + bpm + ' bpm')
	}

	if (peers !== undefined) {
		parts.push('⇄' + peers)
	}

	return parts.length > 0 ? parts.join(' · ') : undefined
}

// The setLinkBpm input box opens at the tempo already on screen, so Enter is never an error on
// an empty field. A session that reported no tempo leaves it genuinely empty.
export const linkBpmInputValue = (bpm?: number): string => (bpm === undefined ? '' : String(bpm))
