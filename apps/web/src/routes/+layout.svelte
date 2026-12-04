<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { LoaderCircle } from '@lucide/svelte';
	import SidebarLeft from '#lib/components/layout/SidebarLeft.svelte';
	import SidebarRight from '#lib/components/layout/SidebarRight.svelte';
	import { ui } from '#lib/stores/ui.svelte.ts';

	let { children } = $props();

	// แสดง Breadcrumb เบาๆ มุมซ้ายบน (หรือเว้นว่างในหน้าแรกให้โล่งสุดๆ)
	const breadcrumb = $derived.by(() => {
		const p = page.url.pathname;
		if (p === '/' || p === '/chat') return { primary: 'New Session', secondary: 'Workspace' };
		if (p.startsWith('/chat/')) return { primary: 'Chat Session', secondary: '' };
		if (p.startsWith('/project')) return { primary: 'Projects', secondary: 'Workspaces' };
		if (p.startsWith('/agent')) return { primary: 'Agents', secondary: 'Personas & Models' };
		if (p.startsWith('/prompt')) return { primary: 'Prompts', secondary: 'Library' };
		if (p.startsWith('/skill')) return { primary: 'Skills', secondary: 'Capabilities' };
		if (p.startsWith('/tools')) return { primary: 'Tools', secondary: 'Integrations' };
		return { primary: 'NeverMore', secondary: '' };
	});

	function handleKeydown(e: KeyboardEvent) {
		const mod = e.metaKey || e.ctrlKey;
		if (mod && e.key.toLowerCase() === 'b') {
			e.preventDefault();
			ui.leftOpen = !ui.leftOpen;
		} else if (mod && e.key === '.') {
			e.preventDefault();
			if (ui.rightOpen) ui.rightMax = false;
			ui.rightOpen = !ui.rightOpen;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex h-dvh w-full overflow-hidden bg-(--color-surface-base) text-text-primary">
	<!-- 1. แถบซ้าย -->
	<SidebarLeft bind:open={ui.leftOpen} />

	<!-- 2. พื้นที่ตรงกลาง: โล่งไร้เส้นขอบคั่น (ซ่อนชั่วคราวเมื่อ SidebarRight ขยายเต็มจอ) -->
	<div
		class="relative min-w-0 flex-1 flex-col overflow-hidden {ui.rightOpen && ui.rightMax
			? 'hidden'
			: 'flex'}"
	>
		<!-- Minimal Header: ไม่มี border-b ไม่รกสายตา สูงเท่ากับปุ่มซ้าย-ขวา (3rem) -->
		<header class="flex h-(--spacing-header) shrink-0 items-center justify-between px-4 select-none">
			<div class="flex min-w-0 items-center gap-2 text-xs">
				<span class="truncate font-medium text-text-primary">
					{breadcrumb.primary}
				</span>
				{#if breadcrumb.secondary}
					<span class="text-text-muted">/</span>
					<span class="truncate text-text-muted">{breadcrumb.secondary}</span>
				{/if}
			</div>
		</header>

		<!-- เนื้อหาหลักของแต่ละหน้า -->
		<main class="scrollbar-thin relative flex min-h-0 flex-1 flex-col overflow-y-auto">
			<svelte:boundary>
				{@render children()}

				{#snippet pending()}
					<div class="flex flex-1 items-center justify-center gap-2 text-xs text-text-muted">
						<LoaderCircle class="size-4 animate-spin text-accent" />
						<span>กำลังโหลด...</span>
					</div>
				{/snippet}

				{#snippet failed(err, reset)}
					<div class="m-auto max-w-sm rounded-(--radius-panel) border border-(--color-border-default) bg-(--color-surface-elevated) p-4 text-center text-xs">
						<p class="font-medium text-danger">ไม่สามารถโหลดข้อมูลได้</p>
						<p class="mt-1 text-text-muted">
							{err instanceof Error ? err.message : String(err)}
						</p>
						<button
							type="button"
							onclick={reset}
							class="mt-3 rounded-md bg-(--color-surface-hover) px-3 py-1.5 font-medium text-text-primary"
						>
							ลองอีกครั้ง
						</button>
					</div>
				{/snippet}
			</svelte:boundary>
		</main>
	</div>

	<!-- 3. แถบขวา -->
	<SidebarRight
		bind:open={ui.rightOpen}
		bind:max={ui.rightMax}
		bind:tabs={ui.rightTabs}
		bind:activeTabId={ui.activeRightTabId}
	/>
</div>
