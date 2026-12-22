import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const LINKEDIN_CONTENT_DIR = path.resolve(__dirname, '..', 'LinkedIn Content')

function serveLinkedInVideos(): Plugin {
    return {
        name: 'serve-linkedin-videos',
        configureServer(server) {
            server.middlewares.use('/Portfolio/content-video', (req, res, next) => {
                const rawUrl = (req.url || '/').split('?')[0]
                const relPath = decodeURIComponent(rawUrl).replace(/^\/+/, '')
                const filePath = path.resolve(LINKEDIN_CONTENT_DIR, relPath)
                if (!filePath.startsWith(LINKEDIN_CONTENT_DIR) || !fs.existsSync(filePath)) {
                    return next()
                }
                const stat = fs.statSync(filePath)
                if (!stat.isFile()) return next()
                const total = stat.size
                const range = req.headers.range
                res.setHeader('Accept-Ranges', 'bytes')
                res.setHeader('Content-Type', 'video/mp4')
                res.setHeader('Cache-Control', 'public, max-age=3600')
                if (range) {
                    const match = /bytes=(\d+)-(\d*)/.exec(range)
                    const start = match ? parseInt(match[1], 10) : 0
                    const end = match && match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1
                    res.statusCode = 206
                    res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`)
                    res.setHeader('Content-Length', end - start + 1)
                    fs.createReadStream(filePath, { start, end }).pipe(res)
                } else {
                    res.statusCode = 200
                    res.setHeader('Content-Length', total)
                    fs.createReadStream(filePath).pipe(res)
                }
            })
        },
    }
}

const STATIC_ROUTES = [
    { slug: 'about', title: 'About — Aditya Malviya | Senior Data Engineer' },
    { slug: 'skills', title: 'Skills — Aditya Malviya | Senior Data Engineer' },
    { slug: 'education', title: 'Education — Aditya Malviya | Senior Data Engineer' },
    { slug: 'experience', title: 'Experience — Aditya Malviya | Senior Data Engineer' },
    { slug: 'projects', title: 'Projects — Aditya Malviya | Senior Data Engineer' },
    { slug: 'research', title: 'Research — Aditya Malviya | Senior Data Engineer' },
    { slug: 'freelance', title: 'Freelance — Aditya Malviya | Senior Data Engineer' },
    { slug: 'contact', title: 'Contact — Aditya Malviya | Senior Data Engineer' },
    { slug: 'content', title: 'Content & Posts — Aditya Malviya | Senior Data Engineer' },
    { slug: 'freelance-draft', title: 'Freelance — Aditya Malviya | Senior Data Engineer' },
    { slug: 'profile', title: 'About — Aditya Malviya | Senior Data Engineer' },
    { slug: 'linkedin', title: 'Content & Posts — Aditya Malviya | Senior Data Engineer' },
    { slug: 'posts', title: 'Content & Posts — Aditya Malviya | Senior Data Engineer' },
]

function generateStaticRoutePages(): Plugin {
    return {
        name: 'generate-static-route-pages',
        apply: 'build',
        closeBundle() {
            const distDir = path.resolve(__dirname, 'dist')
            const indexPath = path.join(distDir, 'index.html')
            if (!fs.existsSync(indexPath)) return
            const baseHtml = fs.readFileSync(indexPath, 'utf8')
            for (const route of STATIC_ROUTES) {
                const canonicalUrl = `https://adityamalviya04692.github.io/Portfolio/${route.slug}`
                const routeHtml = baseHtml
                    .replace(
                        /<meta property="og:url" content="[^"]*"\s*\/>/,
                        `<meta property="og:url" content="${canonicalUrl}" />`,
                    )
                    .replace(
                        /<title>[\s\S]*?<\/title>/,
                        `<title>${route.title}</title>`,
                    )
                const routeDir = path.join(distDir, route.slug)
                fs.mkdirSync(routeDir, { recursive: true })
                fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml)
            }
        },
    }
}

// base must match the GitHub Pages project path: /Portfolio/
export default defineConfig({
    plugins: [react(), serveLinkedInVideos(), generateStaticRoutePages()],
    base: '/Portfolio/',
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    'vendor-react': ['react', 'react-dom'],
                    'vendor-motion': ['framer-motion'],
                    'vendor-icons': ['lucide-react'],
                },
            },
        },
    },
    server: {
        watch: {
            usePolling: true,
            interval: 300,
        },
    },
})
