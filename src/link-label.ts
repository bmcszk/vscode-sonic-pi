// The statusbar tempo item's label. Two pushes carry a tempo and both are the session's real
// one: /link-bpm is the engine's Link timeline tempo, /use-bpm the tempo the last run held. A
// /link-num-peers push is Link's peer count. With no tempo push the label is undefined, so the
// item stays hidden: a bpm the daemon never reported is never displayed.
// When both session and link tempo are known and differ, the label renders BOTH to be honest:
// '90 bpm · link 124' — the session tempo is what playing use_bpm code follows; the link tempo
// is what use_bpm :link code follows. This makes the status bar a truthful tempo surface.
export type TempoData = { linkBpm?: number; sessionBpm?: number; peers?: number }

export const formatTempoLabel = (data: TempoData): string | undefined => {
	const { linkBpm, sessionBpm, peers } = data
	const parts: string[] = []

	if (linkBpm !== undefined && sessionBpm !== undefined && linkBpm !== sessionBpm) {
		// Both known and different: show session tempo first (what use_bpm code follows),
		// then link tempo (what use_bpm :link code follows)
		parts.push('$(watch) ' + sessionBpm + ' bpm')
		parts.push('link ' + linkBpm)
	} else {
		// Single tempo case: linkBpm takes precedence (freshest push), fall back to sessionBpm
		const bpm = linkBpm ?? sessionBpm
		if (bpm !== undefined) {
			parts.push('$(watch) ' + bpm + ' bpm')
		}
	}

	if (peers !== undefined) {
		parts.push('⇄' + peers)
	}

	return parts.length > 0 ? parts.join(' · ') : undefined
}

// The setLinkBpm input box opens at the tempo already on screen, so Enter is never an error on
// an empty field. A session that reported no tempo leaves it genuinely empty.
export const linkBpmInputValue = (bpm?: number): string => (bpm === undefined ? '' : String(bpm))
