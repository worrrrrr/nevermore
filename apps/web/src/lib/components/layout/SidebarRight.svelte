<script lang="ts">
	import type { Snippet } from 'svelte';
	import {
		Maximize,
		PanelRight,
		Minimize,
		Plus,
		Ellipsis,
		ChevronDown,
		Blocks,
		X
	} from '@lucide/svelte';

	export interface RightTab {
		id: string;
		title: string;
		content?: Snippet;
	}

	let {
		max = $bindable(false),
		open = $bindable(true),
		tabs = $bindable<RightTab[]>([
			{ id: 'tab-1', title: 'Preview' },
			{ id: 'tab-2', title: 'Terminal' }
		]),
		activeTabId = $bindable('tab-1')
	}: {
		max?: boolean;
		open?: boolean;
		tabs?: RightTab[];
		activeTabId?: string;
	} = $props();

	// ฟังก์ชันเพิ่ม Tab ใหม่ (ผูกกับปุ่ม +)
	function addTab() {
		const newId = `tab-${crypto.randomUUID().slice(0, 4)}`;
		tabs.push({ id: newId, title: `Tab ${tabs.length + 1}` });
		activeTabId = newId;
	}

	// ฟังก์ชันปิด Tab
	function closeTab(id: string, e: MouseEvent) {
		e.stopPropagation();
		const index = tabs.findIndex((t) => t.id === id);
		tabs = tabs.filter((t) => t.id !== id);
		if (activeTabId === id && tabs.length > 0) {
			activeTabId = tabs[Math.max(0, index - 1)].id;
		}
	}

	let activeTab = $derived(tabs.find((t) => t.id === activeTabId));
</script>

<!-- กล่องนอก: กินพื้นที่จริงใน flex (ไม่ใช้ fixed จึงไม่ทะลุทับเนื้อหาตรงกลาง) -->
<aside
	class="flex h-full flex-col {open
		? max
			? 'min-w-0 flex-1 bg-(--color-surface-base)'
			: 'w-(--spacing-sidebar-right) shrink-0 border-l border-(--color-border-default) bg-(--color-surface-base)'
		: 'w-12 shrink-0 border-l border-transparent bg-transparent'}"
>

	<!-- Header ด้านบน: จัดให้ปุ่ม PanelRight อยู่ขวาสุดพิกัดเดิมตลอดเวลา -->
	<header class="pane-header justify-end">
		<!-- ซ้ายของ Header: แสดงรายการ Multi-Tab เฉพาะตอนเปิด (open) -->
		{#if open}
			<div class="scrollbar-thin mr-2 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
				{#each tabs as tab (tab.id)}
					<div
						role="tab"
						tabindex="0"
						onclick={() => (activeTabId = tab.id)}
						onkeydown={(e) => e.key === 'Enter' && (activeTabId = tab.id)}
						class="group flex max-w-32 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors {activeTabId ===
						tab.id
							? 'bg-(--color-surface-active) text-text-primary'
							: 'text-text-secondary hover:bg-(--color-surface-hover)'}"
					>
						<span class="truncate">{tab.title}</span>
						{#if tabs.length > 1}
							<button
								type="button"
								onclick={(e) => closeTab(tab.id, e)}
								class="rounded p-0.5 opacity-0 group-hover:opacity-100 hover:bg-border-strong"
								aria-label="ปิดแท็บ"
							>
								<X class="size-3" />
							</button>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

		<!-- ขวาของ Header: กลุ่มไอคอนของคุณ (PanelRight อยู่ขวาสุดพิกัดเดิมเสมอ) -->
		<div class="flex shrink-0 items-center gap-1 text-text-secondary">
			{#if open}
				<button type="button" onclick={addTab} class="icon-btn" title="เพิ่มแท็บใหม่">
					<Plus class="size-4" />
				</button>

				{#if max}
					<button
						type="button"
						onclick={() => (max = false)}
						class="icon-btn"
						title="ย่อหน้าต่าง"
					>
						<Minimize class="size-4" />
					</button>
				{:else}
					<button
						type="button"
						onclick={() => (max = true)}
						class="icon-btn"
						title="ขยายเต็มจอ"
					>
						<Maximize class="size-4" />
					</button>
				{/if}
			{/if}

			<!-- ปุ่ม PanelRight อยู่ขวาสุดเสมอ ไม่ขยับหนีเมาส์ทั้งตอนเปิดและปิด -->
			<button
				type="button"
				onclick={() => {
					if (open) max = false; // รีเซ็ตสถานะขยายเต็มจอเมื่อสั่งปิด
					open = !open;
				}}
				class="icon-btn"
				title={open ? 'ซ่อนแถบขวา' : 'แสดงแถบขวา'}
			>
				<PanelRight class="size-4" />
			</button>
		</div>
	</header>

	<!-- เนื้อหาของ Tab ที่กำลังเลือกอยู่ (แสดงเฉพาะตอน open) -->
	{#if open}
		<div class="scrollbar-thin flex-1 overflow-y-auto p-4">
			{#if activeTab?.content}
				{@render activeTab.content()}
			{:else if activeTab}
				<div class="text-xs text-text-muted">
					เนื้อหาของแท็บ: <strong class="text-text-primary">{activeTab.title}</strong>
				</div>
			{:else}
				<div class="flex h-full items-center justify-center text-xs text-text-muted">
					กดปุ่ม + ด้านบนเพื่อเปิดแท็บใหม่
				</div>
			{/if}
		</div>
	{/if}
</aside>
