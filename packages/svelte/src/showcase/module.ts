import {
	ChartColumnIcon,
	FolderTreeIcon,
	LayersIcon,
	LayoutDashboardIcon,
	LayoutTemplateIcon,
	Link2Icon,
	LoaderIcon,
	MessagesSquareIcon,
	MonitorSmartphoneIcon,
	PaletteIcon,
	RectangleHorizontalIcon,
	Rows3Icon,
	PanelsTopLeftIcon,
	SettingsIcon,
	SquarePenIcon,
	TableIcon,
	TextCursorInputIcon,
	ComponentIcon,
	EraserIcon
} from '@lucide/svelte';
import { defineModule, messagesFrom, type ShellModule } from '../lib';
import type { Snippet } from 'svelte';
import { entries } from './log.svelte';
import words from '../../messages/en.json';

/** The pages of the showcase. It is a real app on the workbench, so it looks like what you build. */
export const showcase = defineModule({
	id: 'showcase',
	views: [
		{
			type: 'theme',
			pattern: '/',
			title: () => 'Theme',
			component: () => import('./Theme.svelte')
		},
		{
			type: 'stage',
			pattern: '/stage',
			title: () => 'Work and stage',
			component: () => import('./Stage.svelte')
		},
		{
			type: 'layout',
			pattern: '/layout',
			title: () => 'Layout and text',
			component: () => import('./Layout.svelte')
		},
		{
			type: 'actions',
			pattern: '/actions',
			title: () => 'Buttons and badges',
			component: () => import('./Actions.svelte')
		},
		{
			type: 'controls',
			pattern: '/controls',
			title: () => 'Form controls',
			component: () => import('./Controls.svelte')
		},
		{
			type: 'files',
			pattern: '/files',
			title: () => 'Files',
			component: () => import('./Files.svelte')
		},
		{
			type: 'overlays',
			pattern: '/overlays',
			title: () => 'Overlays',
			component: () => import('./Overlays.svelte')
		},
		{
			type: 'data',
			pattern: '/data',
			title: () => 'Numbers and tables',
			component: () => import('./DataViews.svelte')
		},
		{
			type: 'dashboard',
			pattern: '/dashboard',
			title: () => 'Dashboard',
			component: () => import('./Dashboard.svelte')
		},
		{
			type: 'list',
			pattern: '/list',
			title: () => 'List page',
			component: () => import('./List.svelte')
		},
		{
			type: 'matching',
			pattern: '/matching',
			title: () => 'Matching table',
			component: () => import('./Matching.svelte')
		},
		{
			type: 'record',
			pattern: '/record/:id',
			title: () => 'Record page',
			component: () => import('./Record.svelte')
		},
		{
			type: 'conversation',
			pattern: '/conversation',
			title: () => 'Conversation',
			component: () => import('./Conversation.svelte')
		},
		{
			type: 'hub',
			pattern: '/hub',
			title: () => 'Settings home',
			component: () => import('./Hub.svelte')
		},
		{
			type: 'company',
			pattern: '/company',
			title: () => 'Company',
			component: () => import('./Company.svelte')
		},
		{
			type: 'places',
			pattern: '/places',
			title: () => 'Places',
			component: () => import('./Company.svelte')
		},
		{
			type: 'loading',
			pattern: '/loading',
			title: () => 'Record on its way',
			component: () => import('../lib/views/RecordLoading.svelte')
		},
		{
			type: 'folders',
			pattern: '/folder',
			title: () => 'Documents',
			component: () => import('./Folder.svelte')
		},
		{
			type: 'folder',
			pattern: '/folder/:id',
			title: () => 'Document',
			component: () => import('./Folder.svelte')
		}
	],
	panels: [
		{
			id: 'showcase-log',
			title: 'Log',
			filter: true,
			actions: () => [
				{ id: 'clear', label: 'Clear', icon: EraserIcon, run: () => entries.clear() }
			],
			component: () => import('./LogPanel.svelte')
		}
	]
});

export const menu = (documents: Snippet): ShellModule[] => [
	{
		id: 'parts',
		label: 'Components',
		icon: ComponentIcon,
		items: [
			{ id: 'theme', href: '/', label: 'Theme', icon: PaletteIcon, badge: () => 3 },
			{ id: 'layout', href: '/layout', label: 'Layout and text', icon: Rows3Icon },
			{
				id: 'actions',
				href: '/actions',
				label: 'Buttons and badges',
				icon: RectangleHorizontalIcon
			},
			{
				id: 'controls',
				href: '/controls',
				label: 'Form controls',
				icon: TextCursorInputIcon,
				section: 'Input and data'
			},
			{
				id: 'files',
				href: '/files',
				label: 'Files',
				icon: FolderTreeIcon,
				section: 'Input and data'
			},
			{
				id: 'overlays',
				href: '/overlays',
				label: 'Overlays',
				icon: LayersIcon,
				section: 'Input and data'
			},
			{
				id: 'data',
				href: '/data',
				label: 'Numbers and tables',
				icon: ChartColumnIcon,
				section: 'Input and data'
			}
		]
	},
	{
		id: 'pages',
		label: 'Page kinds',
		icon: LayoutTemplateIcon,
		items: [
			{ id: 'dashboard', href: '/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
			{ id: 'stage', href: '/stage', label: 'Work and stage', icon: MonitorSmartphoneIcon },
			{
				id: 'list',
				href: '/list',
				label: 'List page',
				icon: TableIcon,
				words: ['table', 'rows'],
				children: [
					{ id: 'list-active', href: '/list?status=active', label: 'Active', count: 4 },
					{
						id: 'list-places',
						href: '/list?place=north',
						label: 'By place',
						children: [{ id: 'list-north', href: '/list?place=north', label: 'North', count: 2 }]
					}
				]
			},
			{ id: 'matching', href: '/matching', label: 'Matching table', icon: Link2Icon },
			{ id: 'record', href: '/record/1', label: 'Record page', icon: SquarePenIcon },
			{
				id: 'conversation',
				href: '/conversation',
				label: 'Conversation',
				icon: MessagesSquareIcon
			},
			{ id: 'hub', href: '/hub', label: 'Settings home', icon: SettingsIcon },
			{
				id: 'company',
				href: '/company',
				label: 'Company',
				icon: PanelsTopLeftIcon,
				section: 'Setup'
			},
			{ id: 'places', href: '/places', label: 'Places', icon: PanelsTopLeftIcon, section: 'Setup' },
			{ id: 'loading', href: '/loading', label: 'Record on its way', icon: LoaderIcon }
		]
	},
	{
		id: 'documents',
		label: 'Documents',
		icon: FolderTreeIcon,
		items: [{ id: 'folder', href: '/folder', label: 'Documents', icon: FolderTreeIcon }],
		panel: documents
	}
];

export const messages = messagesFrom({ ...words, app_name: 'Miral UI' });
