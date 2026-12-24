import * as vscode from 'vscode'
import { Cue, CueStore } from './cue-store'

// Sentinel object for the empty-state guidance item (not a real Cue)
export const EMPTY_STATE = Symbol('empty-state')

// Type for tree elements: either a real Cue or the empty-state sentinel
export type CueTreeElement = Cue | typeof EMPTY_STATE

export class CueInspector implements vscode.TreeDataProvider<CueTreeElement> {
	private store: CueStore
	private readonly treeDataChanged = new vscode.EventEmitter<void>()
	readonly onDidChangeTreeData = this.treeDataChanged.event

	constructor(store: CueStore) {
		this.store = store
		store.onChanged = () => this.treeDataChanged.fire()
	}

	getTreeItem(element: CueTreeElement): vscode.TreeItem {
		if (element === EMPTY_STATE) {
			const item = new vscode.TreeItem(
				'No cues yet — cues are sync signals, not sounds',
				vscode.TreeItemCollapsibleState.None,
			)
			item.contextValue = 'cue-empty'
			item.tooltip =
				'A cue is a signal that wakes a live_loop using `sync :name`.\nThe Cue Inspector (this panel) shows cues arriving from Sonic Pi.\nThe test bench (Send Test Cue) sends a cue to wake a synced loop.\nRun a live_loop with `sync :your_cue_name` to see it work.'
			return item
		}
		const item = new vscode.TreeItem(
			`${element.address} ${element.args}`,
			vscode.TreeItemCollapsibleState.None,
		)
		item.contextValue = 'cue'
		item.tooltip = `Time: ${element.time}ms\nAddress: ${element.address}\nArgs: ${element.args}`
		return item
	}

	getChildren(): CueTreeElement[] {
		if (this.store.isPaused()) return []
		const cues = this.store.list()
		return cues.length > 0 ? cues : [EMPTY_STATE]
	}

	setFilter(filter: string | undefined): void {
		this.store.setFilter(filter)
	}

	getFilter(): string | undefined {
		return this.store.getFilter()
	}

	setPaused(paused: boolean): void {
		if (paused) {
			this.store.pause()
		} else {
			this.store.resume()
		}
	}

	isPaused(): boolean {
		return this.store.isPaused()
	}

	clear(): void {
		this.store.clear()
	}

	async insertSync(cue: Cue): Promise<void> {
		const editor = vscode.window.activeTextEditor
		if (!editor) {
			return
		}
		const text = `sync :${cue.address}`
		await editor.edit((editBuilder) => {
			editBuilder.insert(editor.selection.active, text)
		})
	}
}
