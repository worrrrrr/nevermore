// src/lib/ui.svelte.ts
import { browser } from '$app/env';
import type { Snippet } from 'svelte';

export type ThemeMode = 'light' | 'warm' | 'dark' | 'midnight' | 'forest';

export interface RightTab {
	id: string;
	title: string;
	content?: Snippet;
}

export const THEMES: { id: ThemeMode; label: string }[] = [
	{ id: 'light', label: 'Light' },
	{ id: 'warm', label: 'Warm' },
	{ id: 'dark', label: 'Dark' },
	{ id: 'midnight', label: 'Midnight' },
	{ id: 'forest', label: 'Forest' }
];

class WorkspaceUI {
	leftOpen = $state(true);
	rightOpen = $state(false);
	rightMax = $state(false);
	theme = $state<ThemeMode>('dark');

	rightTabs = $state<RightTab[]>([
		{ id: 'tab-preview', title: 'Preview' },
		{ id: 'tab-inspector', title: 'Inspector' }
	]);
	activeRightTabId = $state('tab-preview');

	constructor() {
		if (browser) {
			const savedTheme = localStorage.getItem('nevermore:theme') as ThemeMode | null;
			if (savedTheme && THEMES.some((t) => t.id === savedTheme)) {
				this.theme = savedTheme;
			}
			this.applyTheme(this.theme);
		}
	}

	applyTheme(next: ThemeMode) {
		this.theme = next;
		if (!browser) return;
		if (next === 'light') {
			document.documentElement.removeAttribute('data-theme');
		} else {
			document.documentElement.setAttribute('data-theme', next);
		}
		localStorage.setItem('nevermore:theme', next);
	}

	openRightTab(tab: RightTab) {
		const exists = this.rightTabs.some((t) => t.id === tab.id);
		if (!exists) {
			this.rightTabs.push(tab);
		}
		this.activeRightTabId = tab.id;
		this.rightOpen = true;
	}
}

export const ui = new WorkspaceUI();
