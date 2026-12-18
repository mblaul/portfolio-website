type DialogCommand = 'show-modal' | 'close';

const browserRunsInvokerCommands =
	typeof HTMLButtonElement !== 'undefined' && 'command' in HTMLButtonElement.prototype;

export function runDialogCommandIfUnsupported(dialogId: string, command: DialogCommand) {
	if (browserRunsInvokerCommands) return;
	const dialog = document.getElementById(dialogId);
	if (!(dialog instanceof HTMLDialogElement)) return;
	if (command === 'show-modal') dialog.showModal();
	else dialog.close();
}
