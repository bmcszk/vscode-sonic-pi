import * as vscode from 'vscode'
import { getValidArgumentsAtPosition } from './argsParser'
import { samples, synths, fx, commands } from './builtins/builtins'

const symbolCompletionItems = (
	document: vscode.TextDocument,
	position: vscode.Position,
	keyword: string,
	entries: { id: string; name: string; detail: string }[],
): vscode.CompletionItem[] => {
	const line = document.lineAt(position.line).text
	if (!line.includes(keyword)) return []
	if (line.includes(',') && line.indexOf(',') < position.character) return []
	return entries.map((entry) => ({
		label: entry.id,
		insertText: entry.id,
		detail: entry.name,
		documentation: entry.detail,
	}))
}

export class CommandCompletionItemProvider implements vscode.CompletionItemProvider {
	provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
	): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList<vscode.CompletionItem>> {
		if (document.lineAt(position.line).firstNonWhitespaceCharacterIndex < position.character) {
			return []
		}
		return commands.map((command) => ({
			label: command.token,
		}))
	}
}

export class SampleCompletionItemProvider implements vscode.CompletionItemProvider {
	static triggerCharacters = [':', ',']

	provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
	): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList<vscode.CompletionItem>> {
		return symbolCompletionItems(document, position, 'sample', samples)
	}
}

export class SynthCompletionItemProvider implements vscode.CompletionItemProvider {
	static triggerCharacters = [':', ',']

	provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
	): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList<vscode.CompletionItem>> {
		return symbolCompletionItems(document, position, 'synth', synths)
	}
}

export class FxCompletionItemProvider implements vscode.CompletionItemProvider {
	static triggerCharacters = [':', ',']

	provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
	): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList<vscode.CompletionItem>> {
		return symbolCompletionItems(document, position, 'with_fx', fx)
	}
}

export class ArgumentsCompletionItemProvider implements vscode.CompletionItemProvider {
	static triggerCharacters = [':', ',']

	provideCompletionItems(
		document: vscode.TextDocument,
		position: vscode.Position,
	): vscode.ProviderResult<vscode.CompletionItem[] | vscode.CompletionList<vscode.CompletionItem>> {
		return getValidArgumentsAtPosition(document, position).map((item) => ({
			...item,
			insertText: item.label + ': ',
		}))
	}
}
