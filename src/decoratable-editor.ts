import * as vscode from 'vscode'

export interface DecoratableEditor {
	document: {
		languageId: string
		getText(): string
		uri: { toString(): string }
	}
	setDecorations(
		decorationType: vscode.TextEditorDecorationType,
		decorations: readonly vscode.Range[] | readonly vscode.DecorationOptions[],
	): void
}
