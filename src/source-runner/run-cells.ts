// A run's workspace is what its cell stop and its lens hang on, so both spellings of it live here.
// A cell run names the cells it plays ('cellKey' or 'cellKey|cellKey'). A whole-file run carries no
// workspace and the daemon reports it under its own default, so the sender captures the blocks'
// keys when it sends the run and the first job it reports claims them: sending is the only moment
// both the code and the run are in hand, and the dock of a file run does not exist yet on the first
// play after activation - reading it there mapped no cell and let a mute reach the session stop.
export const DAEMON_DEFAULT_WORKSPACE = 'eval'
const CELL_KEY_SEPARATOR = '|'

// The joined cell keys the runner's live-run registry stores for a run: a cell run's workspace names
// them outright, a whole-file run maps to the keys captured when it was sent.
export const workspaceCells = (workspace: string, pending: string[]): string => {
	if (workspace !== DAEMON_DEFAULT_WORKSPACE) return workspace
	return pending.length > 0 ? pending.join(CELL_KEY_SEPARATOR) : workspace
}

// The cell keys a live job plays.
export const cellsOfRun = (joined: string | undefined): string[] => joined?.split(CELL_KEY_SEPARATOR) ?? []
