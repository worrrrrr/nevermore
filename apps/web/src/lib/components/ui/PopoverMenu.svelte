<!-- src/lib/components/ui/PopoverMenu.svelte -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		open = $bindable(false),
		align = 'left',
		side = 'bottom',
		trigger,
		children
	}: {
		open?: boolean;
		align?: 'left' | 'right';
		side?: 'bottom' | 'right';
		trigger: Snippet<[{ toggle: (e: MouseEvent) => void; open: boolean }]>;
		children: Snippet<[{ close: () => void }]>;
	} = $props();

	let containerEl = $state<HTMLDivElement | null>(null);

	function toggle(e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		open = !open;
	}

	function close() {
		open = false;
	}

	function handleWindowClick(e: MouseEvent) {
		if (!open || !containerEl) return;
		if (!containerEl.contains(e.target as Node)) {
			open = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			open = false;
		}
	}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleKeydown} />

<div bind:this={containerEl} class="relative inline-flex">
	{@render trigger({ toggle, open })}

	{#if open}
		<div
			role="menu"
			tabindex="-1"
			onclick={(e) => e.stopPropagation()}
			onkeydown={(e) => e.stopPropagation()}
			style="box-shadow: var(--shadow-floating);"
			class="absolute z-(--z-dropdown) min-w-48 rounded-panel border border-border-default bg-surface-elevated p-1.5 text-xs text-text-primary
			{side === 'right'
				? 'top-0 left-full ml-2'
				: align === 'right'
					? 'top-full right-0 mt-1'
					: 'top-full left-0 mt-1'}"
		>
			{@render children({ close })}
		</div>
	{/if}
</div>
