<!-- src/lib/components/ui/ChatComposer.svelte -->
<script lang="ts">
	import {
		Plus,
		ArrowUp,
		Square,
		Folder,
		Sparkles,
		ChevronDown,
		SlidersHorizontal
	} from '@lucide/svelte';

	interface OptionItem {
		id: string;
		name: string;
		model?: string;
	}

	let {
		value = $bindable(''),
		projectId = $bindable<string | null>(null),
		agentId = $bindable<string | null>(null),
		model = $bindable('llama3.2'),
		projects = [],
		agents = [],
		models = ['llama3.2', 'qwen2.5-coder:7b', 'deepseek-r1:8b'],
		loading = false,
		placeholder = 'พิมพ์สิ่งที่ต้องการสร้าง หรือถามอะไรก็ได้...',
		onsubmit,
		onstop
	}: {
		value?: string;
		projectId?: string | null;
		agentId?: string | null;
		model?: string;
		projects?: OptionItem[];
		agents?: OptionItem[];
		models?: string[];
		loading?: boolean;
		placeholder?: string;
		onsubmit?: (text: string) => void | Promise<void>;
		onstop?: () => void;
	} = $props();

	let textareaEl = $state<HTMLTextAreaElement | null>(null);

	function autoResize() {
		if (!textareaEl) return;
		textareaEl.style.height = 'auto';
		textareaEl.style.height = `${Math.min(textareaEl.scrollHeight, 200)}px`;
	}

	async function handleSend() {
		const trimmed = value.trim();
		if (!trimmed || loading) return;
		await onsubmit?.(trimmed);
		value = '';
		if (textareaEl) textareaEl.style.height = 'auto';
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			void handleSend();
		}
	}
</script>

<div class="group/composer mx-auto w-full max-w-composer-max px-4">
	<!-- แถวเลือก Project & Agent: จางเบาๆ ตอนปกติ ชัดขึ้นเมื่อ Hover หรือกำลังพิมพ์ -->
	<div class="mb-1.5 flex flex-wrap items-center gap-2 px-1 text-xs text-text-secondary opacity-65 transition-opacity duration-150 group-focus-within/composer:opacity-100 group-hover/composer:opacity-100">
		<label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-surface-hover hover:text-text-primary">
			<Folder class="size-3.5 text-text-muted" />
			<select
				bind:value={projectId}
				class="cursor-pointer appearance-none border-none bg-transparent p-0 pr-1 text-xs font-medium text-inherit focus:ring-0 focus:outline-none"
			>
				<option value={null} class="bg-surface-elevated text-text-primary">Default workspace</option>
				{#each projects as proj (proj.id)}
					<option value={proj.id} class="bg-surface-elevated text-text-primary">{proj.name}</option>
				{/each}
			</select>
			<ChevronDown class="size-3 text-text-muted" />
		</label>

		<label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-surface-hover hover:text-text-primary">
			<Sparkles class="size-3.5 text-accent" />
			<select
				bind:value={agentId}
				onchange={() => {
					const found = agents.find((a) => a.id === agentId);
					if (found?.model) model = found.model;
				}}
				class="cursor-pointer appearance-none border-none bg-transparent p-0 pr-1 text-xs font-medium text-inherit focus:ring-0 focus:outline-none"
			>
				<option value={null} class="bg-surface-elevated text-text-primary">Agent: Default</option>
				{#each agents as agent (agent.id)}
					<option value={agent.id} class="bg-surface-elevated text-text-primary">Agent: {agent.name}</option>
				{/each}
			</select>
			<ChevronDown class="size-3 text-text-muted" />
		</label>
	</div>

	<!-- กล่องพิมพ์หลัก -->
	<div class="composer-box flex flex-col gap-2">
		<textarea
			bind:this={textareaEl}
			bind:value
			rows={1}
			oninput={autoResize}
			onkeydown={handleKeydown}
			{placeholder}
			class="scrollbar-thin max-h-48 min-h-7 w-full resize-none border-none bg-transparent p-0.5 text-sm leading-relaxed text-text-primary placeholder:text-text-muted focus:ring-0 focus:outline-none"
		></textarea>

		<div class="flex items-center justify-between pt-0.5">
			<div class="flex items-center gap-1">
				<button
					type="button"
					class="icon-btn rounded-full border border-border-default"
					title="แนบไฟล์หรือบริบทเพิ่ม"
				>
					<Plus class="size-3.5" />
				</button>
				<a
					href="/tools"
					class="icon-btn opacity-0 transition-opacity group-focus-within/composer:opacity-100 group-hover/composer:opacity-100"
					title="จัดการ Tools & Skills"
				>
					<SlidersHorizontal class="size-3.5" />
				</a>
			</div>

			<div class="flex items-center gap-2">
				<label class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary">
					<select
						bind:value={model}
						class="cursor-pointer appearance-none border-none bg-transparent p-0 pr-1 text-xs font-medium text-inherit focus:ring-0 focus:outline-none"
					>
						{#each models as m (m)}
							<option value={m} class="bg-surface-elevated text-text-primary">{m}</option>
						{/each}
					</select>
					<ChevronDown class="size-3 text-text-muted" />
				</label>

				{#if loading}
					<button
						type="button"
						onclick={onstop}
						class="inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-text-primary text-surface-base transition-opacity hover:opacity-85"
						title="หยุดการสร้างข้อความ"
					>
						<Square class="size-3 fill-current" />
					</button>
				{:else}
					<button
						type="button"
						disabled={!value.trim()}
						onclick={handleSend}
						class="inline-flex size-7 cursor-pointer items-center justify-center rounded-full bg-accent text-text-inverse transition-all hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-30"
						title="ส่งข้อความ (Enter)"
					>
						<ArrowUp class="size-4" />
					</button>
				{/if}
			</div>
		</div>
	</div>
</div>
