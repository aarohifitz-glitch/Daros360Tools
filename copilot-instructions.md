# DAROS 360 TOOLS — MASTER PROJECT DEVELOPMENT INSTRUCTIONS

## 1. Project Overview

Build a professional worldwide All-in-One Online Tools website.

**Brand Name:** Daros 360 Tools  
**Short Brand Name:** Daros 360  
**Tagline:** Every Tool. One Destination.

**Business Concept:**
Provide free, fast, secure and easy-to-use online utilities for worldwide users.

Target users:

- Students
- Developers
- Designers
- Office professionals
- Small businesses
- General internet users

The website should eventually support advertising revenue, affiliate marketing and premium features.

## 2. Important Architecture Decision

This project MUST initially be developed WITHOUT A DATABASE AND WITHOUT A SEPARATE BACKEND.

Do not use:

- PostgreSQL
- MongoDB
- MySQL
- Prisma
- Express.js
- Database migrations
- Backend authentication systems

Do not introduce unnecessary server infrastructure.

Use browser-side processing wherever technically possible.

Use static JSON configuration files to manage tools, categories and website configuration.

Use LocalStorage only for non-sensitive user preferences such as:

- Dark/light theme
- Favorite tools
- Recently used tools
- User interface preferences

All main tool functionality must work without login.

## 3. Technology Stack

Frontend:

- Next.js
- React
- TypeScript
- Tailwind CSS

Processing:

- JavaScript
- TypeScript
- HTML Canvas API
- File API
- Blob API
- Web Workers when useful

Libraries:

- PDF-lib for PDF operations
- JSZip where required
- QR code generation library
- Other lightweight, actively maintained libraries when necessary

Hosting:

- Cloudflare-compatible deployment
- GitHub repository
- CDN delivery

Analytics:

- Google Analytics or Cloudflare Web Analytics

Advertising:

- Prepare integration points for Google AdSense.

## 4. Brand and UI Design

Create a premium SaaS-style user interface.

Brand:
Daros 360 Tools

Short brand name:
Daros 360

Tagline:
Every Tool. One Destination.

Branding requirements:

- Use the approved logo assets at `public/branding/daros-360-logo.png` and
  `public/branding/daros-360-icon.png` through a reusable Logo component.
- Provide full-logo and compact-icon variants; use the full logo in the desktop header and footer.
- Use the compact icon on small screens and as the browser favicon.
- Do not create duplicate logo artwork or display the former brand.
- Apply this palette consistently: blue #2563EB, purple #7658F5, navy #101827, white #FFFFFF, light gray #F3F4F6, and text #1F2937.

Design guidelines:

- Modern and minimal design
- Professional white background
- Purple and blue accent colours
- Clean typography
- Rounded cards
- Subtle shadows
- Consistent spacing
- Responsive design
- Light and dark modes
- Mobile-first layout
- Accessible controls

The interface must be visually consistent across all pages.

Avoid excessive animations, unnecessary gradients and clutter.

## 5. Main Website Pages

Create the following routes:

1. Homepage – /
2. All Tools – /tools
3. Image Tools – /tools/image
4. PDF Tools – /tools/pdf
5. Text Tools – /tools/text
6. Developer Tools – /tools/developer
7. Calculator Tools – /tools/calculators
8. Productivity Tools – /tools/productivity
9. Pricing – /pricing
10. About Us – /about
11. Contact Us – /contact
12. Privacy Policy – /privacy-policy
13. Terms and Conditions – /terms
14. Cookie Policy – /cookie-policy

Every individual tool must have its own SEO-friendly URL.

## 6. Homepage Requirements

Build an attractive homepage with:

- Responsive header
- Daros 360 Tools logo
- Navigation menu
- Global tool search
- Hero section
- Search input
- Popular tools
- Tool categories
- Recently added tools
- Why choose Daros 360 Tools section
- Privacy and security information
- Frequently asked questions
- Footer

Hero heading:
"All Your Essential Tools in One Place"

Hero description:
"Discover free online tools to compress images, manage PDFs, format text, convert files and simplify everyday tasks."

Primary hero CTA:
"Explore All Tools"

Secondary hero CTA:
"Discover Popular Tools"

Footer branding:
"Daros 360 Tools — Every Tool. One Destination."

The homepage must load quickly and work on desktop, tablet and mobile.

## 7. Tool Categories and Initial Tools

Develop the following tools.

### A. Image Tools

1. Image Compressor
2. Image Resizer
3. JPG to PNG Converter
4. PNG to JPG Converter
5. Image to WebP Converter
6. Image Cropper
7. Passport Photo Maker
8. Image to PDF Converter
9. Image Rotator
10. Square Image Maker

### B. PDF Tools

1. Merge PDF
2. Split PDF
3. Compress PDF
4. JPG to PDF
5. PDF to JPG
6. Rotate PDF
7. Extract PDF Pages
8. Add Page Numbers

### C. Text Tools

1. Word Counter
2. Character Counter
3. Case Converter
4. Remove Duplicate Lines
5. Remove Extra Spaces
6. Text Formatter
7. Reverse Text
8. Sort Lines Alphabetically

### D. Developer Tools

1. JSON Formatter
2. JSON Validator
3. Base64 Encoder
4. Base64 Decoder
5. URL Encoder
6. URL Decoder
7. UUID Generator
8. HTML Formatter
9. XML Formatter
10. Timestamp Converter
11. Color Converter
12. Markdown Previewer

### E. Calculator Tools

1. Percentage Calculator
2. Age Calculator
3. Date Difference Calculator
4. Unit Converter
5. BMI Calculator
6. Loan EMI Calculator
7. GST Calculator
8. Discount Calculator

### F. Productivity Tools

1. QR Code Generator
2. Barcode Generator
3. Password Generator
4. Color Picker
5. Gradient Generator
6. Word and Character Counter
7. Text Comparison Tool
8. Markdown Editor

## 8. Individual Tool Page Architecture

Every tool must use a common reusable layout.

Required elements:

- Breadcrumb navigation
- Tool title
- Short description
- Main processing interface
- Input/upload section
- Configuration options
- Process button where appropriate
- Progress indicator
- Preview section
- Download button
- Copy button where appropriate
- Reset button
- Error messages
- Tool instructions
- Frequently asked questions
- Related tools
- SEO content

Do not create separate, inconsistent designs for every tool.

Use reusable components.

Every tool must be fully functional. Never use dummy buttons or placeholder processing.

## 9. File Processing Requirements

Prefer browser-side processing.

Image tools:

- Use Canvas API and browser file processing.
- Support appropriate common image formats.
- Show image preview.
- Allow users to configure dimensions and quality.
- Preserve aspect ratio where applicable.
- Allow downloading processed files.
- Handle invalid images and oversized files.

PDF tools:

- Use PDF-lib or other suitable browser-compatible libraries.
- Support multiple PDF uploads where applicable.
- Allow page selection.
- Provide downloadable results.
- Handle invalid and password-protected PDFs gracefully.
- Explain limitations of PDF compression accurately.

For all uploads:

- Validate file type and size.
- Show progress or processing status.
- Provide meaningful errors.
- Release temporary object URLs when no longer needed.
- Avoid unnecessary network uploads.
- Do not retain user files.

## 10. Search and Tool Discovery

Implement a global search feature.

Requirements:

- Search by tool name.
- Search by description.
- Search by category.
- Display matching tools instantly.
- Support keyboard navigation.
- Display a no-results message.
- Provide popular search suggestions.

Implement category filters and sorting.

## 11. Static Tool Configuration

Maintain tool definitions in:

src/config/tools.ts

Maintain category definitions in:

src/config/categories.ts

Each tool should contain:

- id
- name
- slug
- category
- description
- icon
- seoTitle
- seoDescription
- keywords
- relatedTools
- isActive
- isPopular

Use a central tool registry to dynamically render tool cards, category pages and search results.

Adding a new tool should require minimal changes to the existing architecture.

## 12. Admin and Content Management

Do not build a database-backed admin dashboard initially.

Manage tools and categories using static configuration files.

Enable or disable tools through configuration.

Keep tool metadata separate from processing logic.

Use GitHub commits to publish configuration changes.

## 13. Local User Preferences

Use browser LocalStorage for:

- Favorite tools
- Recently used tools
- Theme preference

Provide clear actions to remove favorites and clear recently used tools.

Handle unavailable LocalStorage safely.

Do not store passwords, payment details or sensitive information in LocalStorage.

## 14. SEO Requirements

Implement:

- Unique title for each tool
- Unique meta description
- Canonical URLs
- Open Graph metadata
- Twitter metadata
- sitemap.xml
- robots.txt
- Structured data where appropriate
- Breadcrumbs
- Internal links
- SEO-friendly URLs

Use server rendering or static generation for discoverable tool pages.

Create original content for every tool.

Avoid duplicate or automatically generated low-value SEO pages.

## 15. Monetization Preparation

Prepare the website for future:

### Advertising

- Google AdSense integration points.
- Configurable advertisement components.
- Responsive ad placements.
- Advertisement labels.
- Do not show intrusive advertisements.

### Affiliate Marketing

- Reusable affiliate link component.
- Affiliate disclosure page.
- Configurable affiliate placements.

### Premium

Prepare the architecture for future premium functionality.

Do not implement subscriptions or payment processing in the initial release.

## 16. Security and Privacy

- No unnecessary file uploads to external servers.
- Validate all inputs.
- Sanitize user-generated content.
- Avoid unsafe HTML rendering.
- Use safe file processing methods.
- Use HTTPS.
- Follow applicable privacy requirements.
- Provide privacy policy and terms.
- Explain browser-side processing accurately.

## 17. Performance

- Optimize images and static assets.
- Lazy-load non-critical components.
- Minimize JavaScript bundles.
- Use code splitting.
- Avoid unnecessary dependencies.
- Use caching appropriately.
- Optimize Core Web Vitals.
- Ensure responsive mobile performance.

## 18. Testing

Implement tests for:

- Image processing
- PDF operations
- Text utilities
- Developer utilities
- Calculators
- Search functionality
- LocalStorage functionality
- Responsive components

Test:

- Chrome
- Edge
- Firefox
- Safari

Run linting, TypeScript checks and tests before completion.

## 19. Project Development Rules

GitHub Copilot MUST:

1. Inspect the repository before changing anything.
2. Read these project instructions.
3. Prepare an implementation plan.
4. Create the project structure.
5. Develop incrementally.
6. Finish one category before starting another.
7. Test every tool.
8. Avoid breaking existing functionality.
9. Use reusable components.
10. Avoid unnecessary packages.
11. Document setup and deployment.
12. Never claim incomplete functionality is complete.
13. Report changed files and test results.
14. Ask before destructive operations.

Do not generate the entire application in a single step.

## 20. Final Expected Result

Deliver a production-ready Daros 360 Tools platform with:

- No database
- No separate backend
- No login requirement
- Browser-based processing
- 50+ useful online tools over time
- Modern responsive interface
- Search and category navigation
- SEO optimization
- Advertising readiness
- Global accessibility
- Fast performance
- Maintainable architecture

Prioritize functionality, quality, security and user experience over the number of tools.
