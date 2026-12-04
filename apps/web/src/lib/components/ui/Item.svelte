<!-- src/lib/components/ui/Item.svelte -->
<script lang="ts">
	import type { Component } from 'svelte';
	import { Ellipsis, Pin, Pencil, Archive, Trash2 } from '@lucide/svelte';
	import PopoverMenu from '#lib/components/ui/PopoverMenu.svelte';

	let {
		href,
		label,
		active = false,
		pinned = false,
		icon: Icon,
		onpin,
		onrename,
		onarchive,
		ondelete
	}: {
		href: string;
		label: string;
		active?: boolean;
		pinned?: boolean;
		icon?: Component<{ class?: string }>;
		onpin?: () => void | Promise<void>;
		onrename?: (newLabel: string) => void | Promise<void>;
		onarchive?: () => void | Promise<void>;
		ondelete?: () => void | Promise<void>;
	} = $props();

	let menuOpen = $state(false);
	let isRenaming = $state(false);
	let draftName = $state('');
	let inputEl = $state<HTMLInputElement | null>(null);

	const hasActions = $derived(Boolean(onpin || onrename || onarchive || ondelete));

	function startRename() {
		draftName = label;
		menuOpen = false;
		isRenaming = true;
		queueMicrotask(() => {
			inputEl?.focus();
			inputEl?.select();
		});
	}

	async function commitRename() {
		if (!isRenaming) return;
		const trimmed = draftName.trim();
		isRenaming = false;
		if (trimmed && trimmed !== label) {
			await onrename?.(trimmed);
		}
	}
</script>

<div
	data-active={active || menuOpen}
	class="nav-item group relative justify-between pr-1.5"
>
	{#if isRenaming}
		<input
			bind:this={inputEl}
			bind:value={draftName}
			onblur={commitRename}
			onkeydown={(e) => {
				if (e.key === 'Enter') void commitRename();
				if (e.key === 'Escape') isRenaming = false;
			}}
			class="w-full rounded bg-surface-base px-1.5 py-0.5 text-xs text-text-primary ring-1 ring-accent focus:outline-none"
		/>
	{:else}
		<a {href} class="flex min-w-0 flex-1 items-center gap-2.5 py-0.5">
			{#if Icon}
				<Icon class="size-4 shrink-0 text-text-secondary" />
			{/if}
			<span class="truncate">{label}</span>
		</a>

		<div class="flex shrink-0 items-center gap-0.5">
			{#if pinned && !menuOpen}
				<Pin class="size-3 text-text-muted group-hover:hidden" />
			{/if}

			{#if hasActions}
				<div class="{menuOpen ? 'flex' : 'hidden group-hover:flex'} items-center">
					<PopoverMenu bind:open={menuOpen} side="right">
						{#snippet trigger({ toggle })}
							<button
								type="button"
								onclick={toggle}
								class="rounded p-1 text-text-secondary hover:bg-surface-active hover:text-text-primary"
								aria-label="ตัวเลือกเพิ่มเติม"
							>
								<Ellipsis class="size-3.5" />
							</button>
						{/snippet}

						{#snippet children({ close })}
							{#if onpin}
								<button
									type="button"
									onclick={() => {
										close();
										void onpin();
									}}
									class="nav-item"
								>
									<Pin class="size-3.5" />
									<span>{pinned ? 'Unpin' : 'Pin'}</span>
								</button>
							{/if}

							{#if onrename}
								<button type="button" onclick={startRename} class="nav-item">
									<Pencil class="size-3.5" />
									<span>Rename</span>
								</button>
							{/if}

							{#if onarchive}
								<button
									type="button"
									onclick={() => {
										close();
										void onarchive();
									}}
									class="nav-item"
								>
									<Archive class="size-3.5" />
									<span>Archive</span>
								</button>
							{/if}

							{#if ondelete}
								<div class="my-1 border-t border-border-subtle"></div>
								<button
									type="button"
									onclick={() => {
										close();
										void ondelete();
									}}
									class="nav-item text-danger hover:bg-danger-soft hover:text-danger"
								>
									<Trash2 class="size-3.5" />
									<span>Delete</span>
								</button>
							{/if}
						{/snippet}
					</PopoverMenu>
				</div>
			{/if}
		</div>
	{/if}
</div>
