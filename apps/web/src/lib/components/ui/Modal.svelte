<!-- src/lib/components/ui/Modal.svelte -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { X } from '@lucide/svelte';

	let {
		open = $bindable(false),
		title = '',
		description = '',
		maxWidth = 'max-w-md',
		children,
		footer
	}: {
		open?: boolean;
		title?: string;
		description?: string;
		maxWidth?: 'max-w-sm' | 'max-w-md' | 'max-w-lg' | 'max-w-2xl';
		children: Snippet;
		footer?: Snippet<[{ close: () => void }]>;
	} = $props();

	function close() {
		open = false;
	}

	function handleKeydown(e: KeyboardEvent) {
		if (open && e.key === 'Escape') {
			e.preventDefault();
			close();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<div
		class="fixed inset-0 z-(--z-modal) flex items-center justify-center p-4"
		role="dialog"
		aria-modal="true"
		aria-label={title || 'Dialog'}
	>
		<!-- ฉากหลังเบลอเบาๆ คลิกเพื่อปิด -->
		<button
			type="button"
			aria-label="ปิดหน้าต่าง"
			onclick={close}
			class="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
		></button>

		<!-- ตัวกล่อง Modal -->
		<div
			class="relative z-10 flex w-full {maxWidth} flex-col rounded-panel border border-border-default bg-surface-elevated shadow-floating"
		>
			{#if title}
				<header class="flex items-start justify-between gap-3 border-b border-border-subtle px-4 py-3">
					<div class="min-w-0">
						<h2 class="truncate text-sm font-semibold text-text-primary">{title}</h2>
						{#if description}
							<p class="mt-0.5 text-xs text-text-muted">{description}</p>
						{/if}
					</div>
					<button type="button" onclick={close} class="icon-btn -mt-0.5 -mr-1" aria-label="ปิด">
						<X class="size-4" />
					</button>
				</header>
			{/if}

			<div class="scrollbar-thin max-h-[75dvh] overflow-y-auto p-4 text-xs text-text-primary">
				{@render children()}
			</div>

			{#if footer}
				<footer class="flex items-center justify-end gap-2 border-t border-border-subtle px-4 py-2.5">
					{@render footer({ close })}
				</footer>
			{/if}
		</div>
	</div>
{/if}
