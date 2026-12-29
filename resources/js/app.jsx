import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { MotionPreferenceProvider } from '@/contexts/MotionPreferenceContext';

const appName = 'FinTrack';

createInertiaApp({
    title: (title) => (title.includes(appName) ? title : `${title} | ${appName}`),
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx'),
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <MotionPreferenceProvider>
                <App {...props} />
            </MotionPreferenceProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});
