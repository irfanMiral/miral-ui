<script lang="ts">
	import { Badge, Button, Columns, Dialog, PageView, Progress, Section, Spinner } from '../lib';

	const variants = ['primary', 'secondary', 'ghost', 'danger'] as const;
	const sizes = ['sm', 'md', 'lg'] as const;
	const tones = ['neutral', 'primary', 'success', 'warning', 'danger'] as const;

	let open = $state(false);
	let loading = $state(false);
	const slow = () => {
		loading = true;
		setTimeout(() => (loading = false), 1500);
	};
</script>

<PageView title="Buttons and badges">
	<Section title="Button">
		{#each sizes as size (size)}
			<div class="flex flex-wrap items-center gap-3">
				<span class="w-10 text-muted-foreground">{size}</span>
				{#each variants as variant (variant)}
					<Button {variant} {size}>{variant}</Button>
				{/each}
			</div>
		{/each}
		<div class="flex flex-wrap items-center gap-3">
			<span class="w-10 text-muted-foreground">state</span>
			<Button variant="primary" disabled>Disabled</Button>
			<Button variant="primary" {loading} onclick={slow}>
				{loading ? 'Saving' : 'Save (1.5s)'}
			</Button>
			<Button href="https://irfanmiral.com">As a link</Button>
			<Button variant="ghost" aria-label="More">⋯</Button>
			<Spinner />
		</div>
	</Section>
	<Section title="Badge" hint="One word of status, always in the same colour.">
		<div class="flex flex-wrap items-center gap-3">
			{#each tones as tone (tone)}<Badge {tone}>{tone}</Badge>{/each}
		</div>
	</Section>
	<Section title="Progress" hint="A bar, a ring or steps. Without a value it keeps moving.">
		<Columns size="narrow">
			<Progress label="Uploading" value={64} striped />
			<Progress label="Storage" value={92} tone="danger" size="lg" text="9.2 of 10 GB" />
			<Progress label="Setup" shape="steps" value={3} max={5} tone="success" text="3 of 5" />
			<Progress label="Looking for printers" size="sm" />
		</Columns>
		<div class="flex flex-wrap items-center gap-6">
			<Progress shape="ring" size="sm" value={25} aria-label="Orders" />
			<Progress shape="ring" value={70} tone="success" aria-label="Goal of the day" />
			<Progress shape="ring" size="lg" value={48} tone="warning" aria-label="Stock" />
			<Progress shape="ring" aria-label="Working" />
		</div>
	</Section>
	<Section title="Dialog">
		<div><Button onclick={() => (open = true)}>Open dialog</Button></div>
		<Dialog bind:open title="Delete booking?" description="This cannot be undone.">
			Escape, the close button and a press outside all close it. Focus returns to the button.
			{#snippet footer()}
				<Button variant="ghost" onclick={() => (open = false)}>Cancel</Button>
				<Button variant="danger" onclick={() => (open = false)}>Delete</Button>
			{/snippet}
		</Dialog>
	</Section>
</PageView>
