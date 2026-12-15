/**
 * Retrocanopy - Core Application Scripts
 * Lightweight, modular client script with zero console errors on minimal pages.
 */

/**
 * Creator Profit Calculator (creators.html)
 */
function updateEarnings(val) {
    const items = parseInt(val, 10) || 0;
    const countElem = document.getElementById('sales-count');
    const retroProfitElem = document.getElementById('retrocanopy-profit');
    const genericProfitElem = document.getElementById('generic-profit');

    if (countElem) {
        countElem.textContent = `${items} items / month`;
    }

    const retroProfit = items * 16;
    const genericProfit = items * 6;

    if (retroProfitElem) {
        retroProfitElem.textContent = `$${retroProfit.toLocaleString()} / mo`;
    }
    if (genericProfitElem) {
        genericProfitElem.textContent = `$${genericProfit.toLocaleString()} / mo`;
    }
}

/**
 * Global Studio / Project Request Dispatcher -> Owner's Hub + Phone Push (ntfy.sh + Email/SMS) + Official Client Email (JosephCole@retrocanopy.com)
 */
(function ensureOfficialTicketDossierLoaded() {
    if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof window.showRetroCanopyTicketCongrats !== 'function') {
        if (!document.querySelector('script[src*="official_ticket_dossier.js"]')) {
            const s = document.createElement('script');
            s.src = 'official_ticket_dossier.js?v=292';
            s.async = true;
            (document.head || document.documentElement).appendChild(s);
        }
    }
})();

if (typeof window.dispatchStudioProjectRequest !== 'function') {
    window.dispatchStudioProjectRequest = async function (rawPayload) {
        const nowIso = new Date().toISOString();
        const reqId = (rawPayload && rawPayload.requestId) || ('RC-PROJ-' + String(Date.now()).slice(-6));
        const name = String((rawPayload && rawPayload.name) || 'Prospective Client').trim();
        const rawContact = String((rawPayload && rawPayload.contact) || '').trim();
        const service = String((rawPayload && rawPayload.service) || 'Custom Project').trim();
        const notes = String((rawPayload && rawPayload.notes) || '').trim();
        const sanitizeEmail = (val) => {
            let s = String(val || '').trim();
            if (!s || !s.includes('@')) return '';
            s = s.replace(/(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})+$/i, (m) => {
                const parts = m.split('@').filter(Boolean);
                return '@' + parts[parts.length - 1];
            });
            const match = s.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
            return match ? match[0] : s;
        };
        const emailVal = sanitizeEmail((rawPayload && rawPayload.email) || rawContact);
        const contact = emailVal && rawContact.includes('@') && !rawContact.includes(' ') ? emailVal : rawContact;
        const phoneVal = (rawPayload && rawPayload.phone) || (!rawContact.includes('@') ? rawContact : '');

        const entry = {
            id: reqId,
            requestId: reqId,
            name,
            contact,
            email: emailVal || contact,
            phone: phoneVal || contact,
            service,
            notes,
            status: 'NEW',
            fulfilled: false,
            date: nowIso,
            createdAt: nowIso
        };

        try {
            const list = JSON.parse(localStorage.getItem('rc_studio_inquiries_v1') || '[]') || [];
            list.unshift(entry);
            localStorage.setItem('rc_studio_inquiries_v1', JSON.stringify(list.slice(0, 200)));
            if (typeof BroadcastChannel !== 'undefined') {
                const ch = new BroadcastChannel('rc_admin_hub_sync_v1');
                ch.postMessage({ type: 'NEW_PROJECT_REQUEST', entry });
                ch.close();
            }
        } catch (_) {}

        const SUPA_URL = 'https://axavvrqyzpwsczpiwmua.supabase.co/rest/v1';
        const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4YXZ2cnF5enB3c2N6cGl3bXVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIwMTA4MDksImV4cCI6MjEwNzU4NjgwOX0.XvOWwBlOBjGYxkQrD8eZvnaWaKb0qMW9HVtWhlnI6Yo';
        const supaRow = {
            order_id: reqId,
            customer_name: name,
            customer_email: emailVal || contact || 'Not Provided',
            customer_phone: phoneVal || contact || 'Not Provided',
            shipping_address: `Studio Project Inquiry (${service})`,
            customer_notes: JSON.stringify({
                isProjectRequest: true,
                requestId: reqId,
                name,
                contact,
                email: emailVal || contact,
                phone: phoneVal || contact,
                service,
                notes,
                createdAt: nowIso
            }),
            items: [{
                model: 'STUDIO-REQ',
                title: service,
                notes: notes || 'Studio Project Inquiry',
                price: 0,
                qty: 1,
                size: 'PROJECT'
            }],
            subtotal_usd: 0,
            shipping_usd: 0,
            discount_usd: 0,
            total_paid_usd: 0,
            payment_status: 'PROJECT_REQUEST',
            is_paid: false,
            stripe_session_id: reqId,
            fulfilled: false,
            fulfilled_at: null,
            paid_at: nowIso
        };

        const supaPromise = fetch(`${SUPA_URL}/retrocanopy_orders?on_conflict=order_id`, {
            method: 'POST',
            headers: {
                'apikey': SUPA_KEY,
                'Authorization': `Bearer ${SUPA_KEY}`,
                'Content-Type': 'application/json',
                'Prefer': 'resolution=merge-duplicates,return=minimal'
            },
            body: JSON.stringify(supaRow)
        }).catch(() => null);

        const ntfyTopic = localStorage.getItem('rc_owner_ntfy_topic_v1') || 'retrocanopy-orders-joseph-777';
        const ntfyPromise = fetch('https://ntfy.sh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                topic: ntfyTopic,
                title: `🚀 New Project Request: ${service}`,
                message: `Client: ${name} (${contact})${notes ? ' — "' + notes.slice(0, 140) + '"' : ''} • Ticket #${reqId}. Tap to open Owner's Hub!`,
                priority: 4,
                tags: ['rocket', 'briefcase'],
                click: 'https://www.retrocanopy.com/admin.html#project-requests'
            })
        }).catch(() => null);

        const officialEmailPromise = fetch('https://axavvrqyzpwsczpiwmua.supabase.co/functions/v1/retrocanopy-stripe-checkout', {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                action: 'send_official_email',
                emailType: 'project_request',
                ticketId: reqId,
                customerName: name,
                customerEmail: emailVal,
                customerPhone: phoneVal,
                contact,
                service,
                notes
            })
        }).catch(() => null);

        const ownerEmail = localStorage.getItem('rc_owner_alert_email_v1') || 'josephcole001.ai@gmail.com';
        const carrierDomain = localStorage.getItem('rc_owner_sms_carrier_v1') || 'spectrum';
        const smsGatewayEmail = (carrierDomain === 'spectrum' || carrierDomain === 'vtext.com')
            ? '6562427202@vtext.com,6562427202@vzwpix.com'
            : `6562427202@${carrierDomain}`;

        const emailPromise = fetch(`https://formsubmit.co/ajax/${encodeURIComponent(ownerEmail)}`, {
            method: 'POST',
            keepalive: true,
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
                _subject: `🚀 New Studio Project Request #${reqId} — ${name} (${service})`,
                                _template: 'table',
                '1_Project_Ticket_ID': reqId,
                '2_Client_Name_Or_Brand': name,
                '3_Client_Contact': contact,
                '4_Service_Requested': service,
                '5_Project_Details_And_Notes': notes || 'No additional notes provided',
                '6_Submitted_At': new Date(nowIso).toLocaleString(),
                '7_Open_In_Owners_Hub': 'https://www.retrocanopy.com/admin.html#project-requests'
            })
        }).catch(() => null);

        await Promise.allSettled([
            supaPromise,
            ntfyPromise,
            officialEmailPromise,
            Promise.race([emailPromise, new Promise((r) => setTimeout(r, 1800))])
        ]);
        return entry;
    };
}

/**
 * Creator Application Submission Handler (creators.html)
 */
async function handleCreatorSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : 'SUBMIT';

    const creatorName = document.getElementById('creator-name')?.value || '';
    const channelUrl = document.getElementById('creator-link')?.value || '';
    const audienceSize = document.getElementById('creator-audience')?.value || '';
    const desiredProducts = document.getElementById('creator-products')?.value || '';
    const businessEmail = document.getElementById('creator-email')?.value || '';
    const notes = document.getElementById('creator-notes')?.value || '';

    if (submitBtn) submitBtn.innerHTML = 'SUBMITTING APPLICATION...';

    const client = window.db || (typeof db !== 'undefined' ? db : null);
    if (client) {
        try {
            const { error } = await client.from('creator_applications').insert([{
                creator_name: creatorName,
                channel_url: channelUrl,
                audience_size: audienceSize,
                desired_products: desiredProducts,
                business_email: businessEmail,
                notes: notes || null
            }]);
            if (error) console.warn('Supabase creator insert notice:', error);
        } catch (err) {
            console.error('Supabase connection error:', err);
        }
    }

    let entry = null;
    if (typeof window.dispatchStudioProjectRequest === 'function') {
        entry = await window.dispatchStudioProjectRequest({
            name: creatorName || 'Creator Applicant',
            contact: businessEmail || channelUrl,
            email: businessEmail,
            service: `Creator Partnership (${desiredProducts || 'Apparel & Merch'})`,
            notes: `Channel: ${channelUrl} | Audience: ${audienceSize}${notes ? ' | Notes: ' + notes : ''}`
        });
    }

    if (submitBtn) submitBtn.innerHTML = originalText;
    form.reset();

    if (typeof window.showRetroCanopyTicketCongrats === 'function') {
        window.showRetroCanopyTicketCongrats({
            isOrder: false,
            ticketId: entry?.requestId || ('RC-PROJ-' + String(Date.now()).slice(-6)),
            customerName: creatorName || 'Creator Applicant',
            contact: businessEmail || channelUrl,
            service: `Creator Partnership (${desiredProducts || 'Apparel & Merch'})`
        });
    } else {
        alert('CREATOR APPLICATION RECEIVED!\n\nThank you for reaching out. Our team will review your channel and reply within 24 hours with your sample kit details.');
    }
}

/**
 * Organization Bulk Order Submission Handler (organizations.html)
 */
async function handleOrgSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : 'SUBMIT';

    const orgName = document.getElementById('org-name')?.value || '';
    const orgType = document.getElementById('org-type')?.value || '';
    const contactName = document.getElementById('org-contact')?.value || '';
    const phone = document.getElementById('org-phone')?.value || '';
    const email = document.getElementById('org-email')?.value || '';
    const deadline = document.getElementById('org-date')?.value || '';
    const quantityTier = document.getElementById('org-qty')?.value || '';
    const taxExempt = document.getElementById('org-tax')?.value || 'No';
    const artworkLink = document.getElementById('org-artwork')?.value || '';
    const notes = document.getElementById('org-notes')?.value || '';

    const productCheckboxes = form.querySelectorAll('input[name="products[]"]:checked');
    const productsNeeded = Array.from(productCheckboxes).map(cb => cb.value);

    if (submitBtn) submitBtn.innerHTML = 'TRANSMITTING QUOTE REQUEST...';

    const client = window.db || (typeof db !== 'undefined' ? db : null);
    if (client) {
        try {
            const { error } = await client.from('organization_orders').insert([{
                organization_name: orgName,
                organization_type: orgType,
                contact_name: contactName,
                phone: phone,
                email: email,
                deadline: deadline || null,
                products_needed: productsNeeded,
                quantity_tier: quantityTier,
                tax_exempt: taxExempt,
                artwork_link: artworkLink || null,
                notes: notes || null
            }]);
            if (error) console.warn('Supabase org insert notice:', error);
        } catch (err) {
            console.error('Supabase connection error:', err);
        }
    }

    let entry = null;
    if (typeof window.dispatchStudioProjectRequest === 'function') {
        entry = await window.dispatchStudioProjectRequest({
            name: `${orgName}${contactName ? ' (' + contactName + ')' : ''}`.trim() || 'Organization Inquiry',
            contact: [email, phone].filter(Boolean).join(' • '),
            email,
            phone,
            service: `Bulk Organization Order (${quantityTier || 'Custom Qty'})`,
            notes: `Org Type: ${orgType} | Products: ${productsNeeded.join(', ') || 'Custom'} | Deadline: ${deadline || 'Flexible'} | Tax Exempt: ${taxExempt}${artworkLink ? ' | Artwork: ' + artworkLink : ''}${notes ? ' | Notes: ' + notes : ''}`
        });
    }

    if (submitBtn) submitBtn.innerHTML = originalText;
    form.reset();

    if (typeof window.showRetroCanopyTicketCongrats === 'function') {
        window.showRetroCanopyTicketCongrats({
            isOrder: false,
            ticketId: entry?.requestId || ('RC-PROJ-' + String(Date.now()).slice(-6)),
            customerName: `${orgName}${contactName ? ' (' + contactName + ')' : ''}`.trim() || 'Organization Inquiry',
            contact: [email, phone].filter(Boolean).join(' • '),
            service: `Bulk Organization Order (${quantityTier || 'Custom Qty'})`
        });
    } else {
        alert('BULK QUOTE REQUEST RECEIVED!\n\nThank you for reaching out. A dedicated account manager will prepare your itemized quote, volume discounts, and digital mockups within 24 business hours.');
    }
}

/**
 * 16-Bit Retrocanopy Crew Interactive Tutorial Intro (index.html)
 * 1) James and his friends walk onto the stage from the left
 * 2) James sips his drink and introduces the website and all of his friends by name
 * 3) After introducing them, James throws his drink cup spinning off-screen
 * 4) Each friend (Chloe, CAB-84, Akari, Grizz, and Dark James & Raven) introduces themselves
 *    and what they do, and then the respective link to their page appears above them!
 */
function initGamerIntro() {
    const stage = document.getElementById('crew-stage');
    const jamesActor = document.getElementById('arcade-character');
    if (!stage) return;

    const heroContainer = document.getElementById('hero-container') || document.querySelector('.hero-container');
    const brandNameEl = document.querySelector('.brand-name');
    const dialogue = document.getElementById('character-dialogue');
    const dialogueSpeaker = document.getElementById('dialogue-speaker');
    const dialogueText = document.getElementById('dialogue-text');
    const dialogueHint = document.getElementById('dialogue-hint');
    const skipIntroBtn = document.getElementById('skip-intro-btn');
    const thrownCup = document.getElementById('thrown-drink-cup');
    const flickerO = document.getElementById('flicker-o') || document.querySelector('.flicker-letter');
    const oHitSpark = document.getElementById('o-hit-spark');
    const oShockwaveRing = document.getElementById('o-shockwave-ring');
    const sabotageScreenFlash = document.getElementById('sabotage-screen-flash');
    const villainProjectile = document.getElementById('villain-projectile');
    const lofiMusicBtn = document.getElementById('lofi-music-btn');
    const lofiMusicLabel = document.getElementById('lofi-music-label');

    const jamesFrames = {
        walk1: document.getElementById('frame-walk1'),
        walk2: document.getElementById('frame-walk2'),
        sip: document.getElementById('frame-sip'),
        talk1Drink: document.getElementById('frame-talk1-drink'),
        talk2Drink: document.getElementById('frame-talk2-drink'),
        throwCup: document.getElementById('frame-throw'),
        talk1: document.getElementById('frame-talk1'),
        talk2: document.getElementById('frame-talk2'),
        idle: document.getElementById('frame-idle'),
        exit: document.getElementById('frame-exit')
    };

    const villainOrder = [];
    const crewOrder = ['cab84', 'chloe', 'akari', 'grizz'];
    const friendsOnlyOrder = ['cab84', 'chloe', 'akari', 'grizz'];
    const synthIntroOrder = ['chloe', 'cab84', 'akari', 'grizz'];
    const allActorsOrder = [...crewOrder];
    const crewActors = {};
    allActorsOrder.forEach((id) => {
        const el = id === 'james' ? jamesActor : document.getElementById(`actor-${id}`);
        const linkSlot = document.getElementById(`link-slot-${id}`);
        if (el) {
            crewActors[id] = {
                id,
                el,
                linkSlot,
                posX: -450,
                posY: 0,
                currentScale: 1,
                targetX: 0,
                targetY: 0,
                walkInSpeed: 220,
                width: 150,
                arrived: false,
                isHovered: false,
                walkFrame: 0
            };
        }
    });

    // Hologram Owl Butler ("SYN") Cinematic Gaming Culture Shift Journey Stage
    const holoStage = document.getElementById('holo-butler-journey-stage');
    const holoEraCanvas = document.getElementById('holo-era-canvas');
    const shutteredArcadeStaticCanvas = document.getElementById('shuttered-arcade-static-canvas');
    const tvPileStaticCanvas = document.getElementById('tv-pile-static-canvas');
    const synthOpeningGreetingEl = document.getElementById('synth-opening-greeting');
    const synthGreetingTextEl = document.getElementById('synth-greeting-text');
    const crewActionBackdropFlashEl = document.getElementById('crew-action-backdrop-flash');
    const actionFlashLayers = document.querySelectorAll('.action-flash-layer');
    const holoEraSlides = document.querySelectorAll('.holo-era-slide');
    const holoDialogueCard = document.getElementById('holo-dialogue-card');
    const holoDialogueText = document.getElementById('holo-dialogue-text');
    const holoEraTag = document.getElementById('holo-era-tag');
    const holoNextBtn = document.getElementById('holo-next-btn');
    const holoTimelinePills = document.querySelectorAll('.holo-era-pill');
    const owlActorEl = document.getElementById('actor-owl-butler');
    const synthSteampunkComingSoonEl = document.getElementById('synth-steampunk-coming-soon');
    const holoDramaticFlash = document.getElementById('holo-dramatic-flash');

    function isAdminSiteUnlocked() {
        try {
            if (localStorage.getItem('rc_session_logged_out_v1') === '1') return false;
            if (window.RetroAuthHub && typeof window.RetroAuthHub.isAdminLoggedIn === 'function') {
                return Boolean(window.RetroAuthHub.isAdminLoggedIn());
            }
            const isAdminFlag = localStorage.getItem('rc_is_admin_v1') === 'true';
            const adminEmail = (localStorage.getItem('rc_current_admin_email_v1') || '').trim().toLowerCase();
            const adminDb = JSON.parse(localStorage.getItem('rc_admin_accounts_v2') || '{}') || {};
            const isOwnerEmail = adminEmail === 'josephcole001.ai@gmail.com' || adminEmail === 'josephcole001.a1@gmail.com';
            const isApprovedAdmin = Boolean(
                isAdminFlag &&
                adminEmail &&
                (isOwnerEmail || (adminDb[adminEmail] && adminDb[adminEmail].status === 'Approved' && !adminDb[adminEmail].deleted))
            );
            if (!isApprovedAdmin) {
                localStorage.removeItem('rc_is_admin_v1');
                localStorage.removeItem('rc_current_admin_email_v1');
            }
            return isApprovedAdmin;
        } catch (_) {
            return false;
        }
    }
    function isAnyUserLoggedIn() {
        try {
            if (localStorage.getItem('rc_session_logged_out_v1') === '1') return false;
            if (isAdminSiteUnlocked()) return true;
            const hasPilotUser = Boolean(
                (localStorage.getItem('rc_current_user_v1') || '').trim() ||
                (localStorage.getItem('rc_current_user_v2') || '').trim() ||
                (localStorage.getItem('rc_botpit_active_user_v1') || '').trim()
            );
            return hasPilotUser;
        } catch (_) {
            return false;
        }
    }
    let TEASER_COMING_SOON_MODE = false;
    const IS_LOCAL_DEV_SERVER = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    const fullPrologueSteps = [
        {
            eraIndex: 0,
            mood: 'nostalgia',
            eraTag: 'SYNTH  \u2022  1980s \u2014 WHERE IT ALL BEGAN',
            talkPose: 'idle',
            audioStartSec: 14.40,
            holdMs: 8140,
            text: "Do you remember the first time, when a glowing screen felt like a doorway to another world?"
        },
        {
            eraIndex: 1,
            mood: 'nostalgia',
            eraTag: 'SYNTH  \u2022  1990s \u2014 FRIDAY NIGHTS',
            talkPose: 'idle',
            audioStartSec: 22.54,
            holdMs: 10640,
            text: "No phones. No algorithms. Just your best friends on the living room floor, wishing the weekend would never end."
        },
        {
            eraIndex: 2,
            mood: 'youth',
            eraTag: 'SYNTH  \u2022  EARLY 2000s \u2014 GROWING UP TOGETHER',
            talkPose: 'idle',
            audioStartSec: 33.18,
            holdMs: 10790,
            text: "We grew up in those late night rooms. Tangled controller cords, open binders, and laughter at two in the morning."
        },
        {
            eraIndex: 3,
            mood: 'youth',
            eraTag: 'SYNTH  \u2022  2000s \u2014 MORE THAN A GAME',
            talkPose: 'idle',
            audioStartSec: 43.97,
            holdMs: 10660,
            text: "It was never just pixels on glass. It was where we found our people, our music, and a place we truly belonged."
        },
        {
            eraIndex: 4,
            mood: 'heartbreak',
            eraTag: 'SYNTH  \u2022  THE SHIFT \u2014 WHEN THE LIGHTS WENT OUT',
            talkPose: 'idle',
            audioStartSec: 54.63,
            holdMs: 12810,
            text: "And then, almost without noticing, we grew up. Our favorite hangouts went dark in the rain, and the room fell quiet."
        },
        {
            eraIndex: 5,
            mood: 'heartbreak',
            eraTag: 'SYNTH  \u2022  THE SHIFT \u2014 LOST IN THE STATIC',
            talkPose: 'idle',
            audioStartSec: 67.44,
            holdMs: 10530,
            text: "What used to be built on love, was buried beneath paywalls, timers, and cold, lonely static."
        },
        {
            eraIndex: 6,
            mood: 'rebirth',
            eraTag: 'SYNTH  \u2022  THE SPARK \u2014 REFUSING TO FORGET',
            talkPose: 'idle',
            audioStartSec: 77.97,
            holdMs: 10050,
            text: "Because that feeling, that warmth of sitting shoulder to shoulder, was never meant to be sold back to us in pieces."
        },
        {
            eraIndex: 7,
            mood: 'rebirth',
            eraTag: 'SYNTH  \u2022  HOME \u2014 THE RETROCANOPY SANCTUARY',
            talkPose: 'talk2',
            audioStartSec: 88.02,
            holdMs: 10750,
            text: "So we built a sanctuary to keep the soul of it alive. Welcome home to Retrocanopy. You are never alone here."
        },
        {
            eraIndex: 8,
            mood: 'rebirth',
            eraTag: TEASER_COMING_SOON_MODE ? 'SYNTH  \u2022  COMING SOON 11/14' : 'SYNTH  \u2022  OUTRO \u2014 WELCOMING THE CREW',
            talkPose: 'idle',
            audioStartSec: 98.77,
            holdMs: TEASER_COMING_SOON_MODE ? 5500 : 11180,
            text: TEASER_COMING_SOON_MODE
                ? "Coming soon... 11/14."
                : "Now dry your eyes, old friend. Allow me to welcome in the crew who built this home for you. Everyone, come on out."
        },
        {
            eraIndex: 9,
            mood: 'rebirth',
            crewId: 'chloe',
            eraTag: 'SYNTH  \u2022  MEET CHLOE \u2014 THE SHOP',
            talkPose: 'idle',
            audioStartSec: 109.95,
            holdMs: 9810,
            text: "First is Chloe, who runs the Shop, crafting our retro streetwear, custom hats, and limited community drops."
        },
        {
            eraIndex: 10,
            mood: 'rebirth',
            crewId: 'cab84',
            eraTag: 'SYNTH  \u2022  MEET CAB-84 \u2014 THE ARCADE',
            talkPose: 'idle',
            audioStartSec: 119.76,
            holdMs: 9560,
            text: "Beside her is CAB-84, who powers the Arcade, keeping our free retro games and high score battles alive."
        },
        {
            eraIndex: 11,
            mood: 'rebirth',
            crewId: 'akari',
            eraTag: 'SYNTH  \u2022  MEET AKARI \u2014 CULTURE HUB',
            talkPose: 'idle',
            audioStartSec: 129.32,
            holdMs: 10730,
            text: "Next is Akari, curator of our Culture Hub, a home for community chat, pixel art, music, and trading cards."
        },
        {
            eraIndex: 12,
            mood: 'rebirth',
            crewId: 'grizz',
            eraTag: 'SYNTH  \u2022  MEET GRIZZ \u2014 CREATORS & BULK',
            talkPose: 'idle',
            audioStartSec: 140.05,
            holdMs: 14330,
            text: "And finally, Grizz, who leads Creator Collabs and custom Bulk Orders, printing and shipping everything in-house with care. Take a look around, old friend. You are home."
        }
    ];

    let prologueSteps = TEASER_COMING_SOON_MODE ? fullPrologueSteps.slice(0, 9) : fullPrologueSteps.slice(0, 8);

    function syncTeaserModePrologueState() {
        const scene8 = fullPrologueSteps[8];
        if (scene8) {
            scene8.eraTag = TEASER_COMING_SOON_MODE ? 'SYNTH  \u2022  COMING SOON 11/14' : 'SYNTH  \u2022  OUTRO \u2014 WELCOMING THE CREW';
            scene8.holdMs = TEASER_COMING_SOON_MODE ? 5500 : 11180;
            scene8.text = TEASER_COMING_SOON_MODE
                ? "Coming soon... 11/14."
                : "Now dry your eyes, old friend. Allow me to welcome in the crew who built this home for you. Everyone, come on out.";
        }
        prologueSteps = TEASER_COMING_SOON_MODE ? fullPrologueSteps.slice(0, 9) : fullPrologueSteps.slice(0, 8);
        if (skipIntroBtn) {
            skipIntroBtn.style.display = '';
        }
        const synEl = document.getElementById('syn-journey-audio');
        if (synEl) {
            const desiredSynSrc = TEASER_COMING_SOON_MODE ? 'assets/syn_journey_teaser.wav?v=102' : 'assets/syn_journey.wav?v=102';
            const curSynAttr = synEl.getAttribute('src') || '';
            if (curSynAttr !== desiredSynSrc && synEl.paused) {
                synEl.setAttribute('src', desiredSynSrc);
            }
        }
        if (typeof synVoicePool !== 'undefined' && synVoicePool[8]) {
            try {
                synVoicePool[8].src = TEASER_COMING_SOON_MODE ? 'assets/voice/syn_8_teaser.wav?v=102' : 'assets/voice/syn_8.wav?v=102';
            } catch (_) {}
        }
    }

    const scriptSteps = [
        {
            id: 'chloe',
            speaker: 'CHLOE \u2022 THE SHOP',
            text: "I'm Chloe! I run the Shop \u2014 grab our retro streetwear, hats, and limited merch drops.",
            holdMs: 2100
        },
        {
            id: 'cab84',
            speaker: 'CAB-84 \u2022 THE ARCADE',
            text: "I'm CAB-84! I power the Arcade \u2014 jump into our free retro games and beat the high score!",
            holdMs: 2100
        },
        {
            id: 'akari',
            speaker: 'AKARI \u2022 CULTURE HUB',
            text: "Hmmm...",
            holdMs: 2100
        },
        {
            id: 'grizz',
            speaker: 'GRIZZ \u2022 CREATORS & BULK',
            text: "I'm Grizz! I run Creator Collabs and custom Bulk Orders \u2014 we print and ship everything in-house.",
            holdMs: 2200
        }
    ];

    let talkAnimTimer = null;
    let typeTimer = null;
    let advanceTimer = null;
    let isTyping = false;
    let inPrologue = false;
    let currentPrologueIndex = -1;
    let isThrowingAtO = false;
    let hasSabotagedO = false;
    let currentStepIndex = -1;
    let sequenceComplete = false;
    let jamesHasExited = true;
    let isTransitioningExit = false;

    function triggerOSabotageEffect(playFlash = true) {
        if (!hasSabotagedO) {
            hasSabotagedO = true;
            if (flickerO) {
                flickerO.classList.add('sabotaged');
            }
        }
        if (playFlash) {
            playSabotageBoomSound();
            if (brandNameEl) {
                brandNameEl.classList.remove('sabotage-camera-shake');
                void brandNameEl.offsetWidth;
                brandNameEl.classList.add('sabotage-camera-shake');
            }
            if (oHitSpark) {
                oHitSpark.classList.remove('burst');
                void oHitSpark.offsetWidth;
                oHitSpark.classList.add('burst');
            }
            if (oShockwaveRing) {
                oShockwaveRing.classList.remove('burst');
                void oShockwaveRing.offsetWidth;
                oShockwaveRing.classList.add('burst');
            }
            if (sabotageScreenFlash) {
                sabotageScreenFlash.classList.remove('active');
                void sabotageScreenFlash.offsetWidth;
                sabotageScreenFlash.classList.add('active');
            }
        }
    }

    const stage3dDioramaReflectionEl = document.getElementById('stage-3d-diorama-reflection');

    /**
     * Concept 1 & Concept 3A Final:
     * 1) Multi-Slice Thick 3D Voxel Extrusion Stack (.voxel-3d-extrusion-stack) behind every Crew Member & Synth
     *    so the 2D sprites look thick and pop out in 3D space
     * 2) Real-Time Inverted Floor Mirror Reflections (.crew-floor-mirror / .owl-floor-mirror) on the 3D Neon-Grid Floor
     * 3) Smooth 3D Stage Camera Mouse-Tilt Parallax (--stage-tilt-x, --stage-tilt-y)
     */
    function syncContainer3DVoxelAndMirror(spriteContainerEl, actorRootEl, activeFrameImg) {
        // Single clean 3D-shaded sprite per character (no stacked duplicate slices)
    }

    function triggerIntro360Spin() {
        // Characters stay front-facing in their spots
    }

    function init3DVoxelStageAndActors() {
        // Remove any legacy stacked slices, canvases, or duplicate mirror images
        allActorsOrder.forEach((id) => {
            const actor = crewActors[id];
            if (!actor || !actor.el) return;
            const container = actor.el.querySelector('.gamer-frame-container');
            if (container) {
                container.classList.remove('figurine-3d-ready');
                const oldCanvas = container.querySelector('.char-3d-statue-canvas');
                if (oldCanvas) oldCanvas.remove();
                const oldStack = container.querySelector('.voxel-3d-extrusion-stack');
                if (oldStack) oldStack.remove();
            }
            const oldMirror = actor.el.querySelector('.crew-floor-mirror');
            if (oldMirror) oldMirror.remove();
        });

        if (owlActorEl) {
            const owlWrap = owlActorEl.querySelector('.holo-owl-sprite-wrap');
            if (owlWrap) {
                const oldStack = owlWrap.querySelector('.voxel-3d-extrusion-stack');
                if (oldStack) oldStack.remove();
            }
            const oldMirror = owlActorEl.querySelector('.owl-floor-mirror');
            if (oldMirror) oldMirror.remove();
        }
    }

    function showJamesFrame(name) {
        for (const [key, el] of Object.entries(jamesFrames)) {
            if (el) {
                el.classList.toggle('active', key === name);
            }
        }
    }

    function setActorFacing(id, faceLeft) {
        const actor = crewActors[id];
        if (!actor || !actor.el) return;
        const containers = actor.el.querySelectorAll('.gamer-frame-container');
        containers.forEach((container) => {
            container.style.transform = faceLeft ? 'scaleX(-1)' : '';
        });
    }

    function setActorPose(id, poseName) {
        if (id === 'james') {
            showJamesFrame(poseName);
            return;
        }
        const actor = crewActors[id];
        if (!actor || !actor.el) return;
        const containers = actor.el.querySelectorAll('.gamer-frame-container');
        containers.forEach((container) => {
            const w1 = container.querySelector('.frame-walk1');
            const w2 = container.querySelector('.frame-walk2');
            const w3 = container.querySelector('.frame-walk3');
            const idle = container.querySelector('.frame-idle');
            const t1 = container.querySelector('.frame-talk1');
            const t2 = container.querySelector('.frame-talk2');
            const th = container.querySelector('.frame-throw');
            const bk = container.querySelector('.frame-back');
            const bkw = container.querySelector('.frame-back-windup');
            const bkt = container.querySelector('.frame-back-throw');
            if (w1) w1.classList.toggle('active', poseName === 'walk1');
            if (w2) w2.classList.toggle('active', poseName === 'walk2');
            if (w3) w3.classList.toggle('active', poseName === 'walk3');
            if (idle) idle.classList.toggle('active', poseName === 'idle');
            if (t1) t1.classList.toggle('active', poseName === 'talk1');
            if (t2) t2.classList.toggle('active', poseName === 'talk2');
            if (th) th.classList.toggle('active', poseName === 'throw');
            if (bk) bk.classList.toggle('active', poseName === 'back');
            if (bkw) bkw.classList.toggle('active', poseName === 'backWindup');
            if (bkt) bkt.classList.toggle('active', poseName === 'backThrow');

            const activeImg = container.querySelector('.g-frame.active') || idle;
            syncContainer3DVoxelAndMirror(container, actor.el, activeImg);
        });
    }

    init3DVoxelStageAndActors();

    function computeVillainPositions() {
        const vw = window.innerWidth;
        const raven = crewActors.raven;
        const dj = crewActors.darkjames;
        const ravenW = raven ? (raven.el.getBoundingClientRect().width || 180) : 180;
        const djW = dj ? (dj.el.getBoundingClientRect().width || 165) : 165;
        const pairGap = Math.max(18, Math.min(48, vw * 0.03));
        const totalPairW = ravenW + pairGap + djW;
        const startX = Math.round((vw - totalPairW) / 2);

        if (raven) {
            raven.width = ravenW;
            raven.targetX = startX;
        }
        if (dj) {
            dj.width = djW;
            dj.targetX = startX + ravenW + pairGap;
        }
    }

    function computeTargetPositions(excludeJames = jamesHasExited, reserveLeftForSyn = false) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const activeOrder = excludeJames ? friendsOnlyOrder : crewOrder;
        const isMobile = vw <= 768;

        // Measure each character's base unscaled width
        const baseWidths = {};
        activeOrder.forEach((id) => {
            const actor = crewActors[id];
            if (!actor) return;
            const spriteEl = actor.el.querySelector('.gamer-frame-container');
            baseWidths[id] = actor.el.offsetWidth || (spriteEl ? spriteEl.offsetWidth : 0) || 185;
            actor.width = baseWidths[id];
        });

        // Mobile 2x2 Staggered Arcade Stage Formation (when all 4 crew are on stage after Synth's intro)
        if (isMobile && !reserveLeftForSyn && activeOrder.length === 4) {
            const upperScale = vh < 720 ? 0.50 : 0.54;
            const lowerScale = vh < 720 ? 0.54 : 0.58;
            const upperRowY = -Math.round(Math.max(255, Math.min(286, vh * 0.335)));
            const lowerRowY = -6;
            const leftColCenterX = Math.round(vw * 0.25);
            const rightColCenterX = Math.round(vw * 0.75);

            const mobileSlots = {
                chloe: { centerX: leftColCenterX,  targetY: upperRowY, scale: upperScale, zIndex: 996 },
                akari: { centerX: rightColCenterX, targetY: upperRowY, scale: upperScale, zIndex: 997 },
                cab84: { centerX: leftColCenterX,  targetY: lowerRowY, scale: lowerScale, zIndex: 1005 },
                grizz: { centerX: rightColCenterX, targetY: lowerRowY, scale: lowerScale, zIndex: 1006 }
            };

            activeOrder.forEach((id) => {
                const actor = crewActors[id];
                if (!actor) return;
                const slot = mobileSlots[id] || { centerX: Math.round(vw * 0.5), targetY: lowerRowY, scale: lowerScale, zIndex: 1000 };
                const baseW = baseWidths[id] || 185;
                actor.targetX = Math.round(slot.centerX - baseW * 0.5);
                actor.targetY = slot.targetY;
                actor.targetScale = slot.scale;
                actor.targetZIndex = slot.zIndex;
                actor.width = Math.round(baseW * slot.scale);
                if (actor.el) {
                    actor.el.style.transformOrigin = 'bottom center';
                    actor.el.style.zIndex = String(actor.targetZIndex);
                }
            });

            if (excludeJames && crewActors.james) {
                crewActors.james.targetX = vw + 220;
                crewActors.james.targetY = 0;
                crewActors.james.targetScale = 1;
            }
            return;
        }

        // Reserve left space only while Synth is actively introducing the crew on the left
        const leftZoneStart = reserveLeftForSyn
            ? (isMobile ? Math.round(vw * 0.16) : Math.max(230, Math.min(355, Math.round(vw * 0.21))))
            : 0;
        const availW = Math.max(260, vw - leftZoneStart);
        const sidePad = Math.max(10, Math.round(vw * (isMobile ? 0.025 : 0.04)));
        const maxAllowedSpan = Math.max(240, availW - sidePad * 2);

        // V-Formation horizontal step ratio (< 1.0 pulls characters closer together toward the center
        // because adjacent characters sit at different Y depths on the 3D floor!)
        const stepRatio = isMobile ? 0.72 : 0.78;
        let rawSpan = 0;
        activeOrder.forEach((id, idx) => {
            const w = baseWidths[id] || 185;
            if (idx < activeOrder.length - 1) {
                rawSpan += w * stepRatio;
            } else {
                rawSpan += w;
            }
        });

        // Guarantee 100% of characters fit inside the viewport on mobile & narrow screens without ever clipping!
        const fitScale = rawSpan > maxAllowedSpan
            ? Math.max(0.46, Math.min(1.0, maxAllowedSpan / rawSpan))
            : 1.0;

        const actualSpan = rawSpan * fitScale;
        let cursorX = leftZoneStart + Math.max(sidePad, Math.round((availW - actualSpan) * 0.5));

        // V-Formation Depth Tiers:
        // Outer wings (Chloe & Grizz) sit higher/deeper on the 3D perspective stage floor,
        // while the center pair (CAB-84 & Akari) step forward to the front apex of the V!
        const wingDepthY = Math.round((isMobile ? -32 : -46) * Math.max(0.75, fitScale));
        const apexFrontY = Math.round((isMobile ? 4 : 8) * Math.max(0.75, fitScale));

        activeOrder.forEach((id, idx) => {
            const actor = crewActors[id];
            if (!actor) return;
            const isOuterWing = (idx === 0 || idx === activeOrder.length - 1);
            const roleScale = isOuterWing ? 0.95 : 1.0;
            const finalScale = Number((roleScale * fitScale).toFixed(3));
            const baseW = baseWidths[id] || 185;

            // Since transform-origin is bottom center, compensate X for scale so visual left edge aligns with cursorX
            const scaleOffsetX = (baseW * (1 - finalScale)) * 0.5;
            actor.targetX = Math.round(cursorX - scaleOffsetX);
            actor.targetY = isOuterWing ? wingDepthY : apexFrontY;
            actor.targetScale = finalScale;
            actor.targetZIndex = isOuterWing ? 996 : 1005;
            actor.width = Math.round(baseW * finalScale);
            if (actor.el) {
                actor.el.style.transformOrigin = 'bottom center';
                actor.el.style.zIndex = String(actor.targetZIndex);
            }

            cursorX += Math.round(baseW * fitScale * stepRatio);
        });

        if (excludeJames && crewActors.james) {
            crewActors.james.targetX = vw + 220;
            crewActors.james.targetY = 0;
            crewActors.james.targetScale = 1;
        }
    }

    function positionDialogueAbove(id) {
        const actor = crewActors[id];
        if (!actor || !dialogue) return;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const bubbleW = Math.min(vw * 0.9, 430);
        const rect = actor.el ? actor.el.getBoundingClientRect() : null;
        const actorCenterX = (rect && rect.width > 0)
            ? (rect.left + rect.width / 2)
            : (actor.targetX + (actor.el ? actor.el.offsetWidth : actor.width) / 2);

        // Clamp bubble horizontal center so it never clips off left/right screen edge
        const minCenter = bubbleW / 2 + 12;
        const maxCenter = vw - bubbleW / 2 - 12;
        const clampedCenter = Math.max(minCenter, Math.min(maxCenter, actorCenterX));

        dialogue.style.left = `${clampedCenter.toFixed(1)}px`;

        // Dynamically set bottom above the speaking character's height, while guaranteeing it never covers RETROCANOPY!
        const actorVisualBottomFromTop = (rect && rect.height > 0) ? rect.top : (vh - (actor.el ? actor.el.offsetHeight : 240));
        const actorH = Math.max(160, vh - actorVisualBottomFromTop);
        const bubbleH = dialogue.offsetHeight || 115;
        let maxAllowedBottom = vh - 165;
        if (brandNameEl) {
            const brandRect = brandNameEl.getBoundingClientRect();
            const safeTopY = brandRect.bottom + 16;
            maxAllowedBottom = Math.max(195, vh - safeTopY - bubbleH);
        }
        const targetBottom = Math.max(195, Math.min(maxAllowedBottom, actorH + 8));
        dialogue.style.bottom = `${Math.round(targetBottom)}px`;

        // Point speech bubble tail directly at the speaking character
        const tailOffsetPx = Math.max(24, Math.min(bubbleW - 24, bubbleW / 2 + (actorCenterX - clampedCenter)));
        dialogue.style.setProperty('--tail-left', `${tailOffsetPx.toFixed(1)}px`);
    }

    function setSpeakingHighlight(activeId) {
        allActorsOrder.forEach((id) => {
            const actor = crewActors[id];
            if (actor && actor.el) {
                actor.el.classList.toggle('speaking', id === activeId);
            }
        });
        if (dialogue) {
            dialogue.classList.toggle('villain-speaking', activeId === 'darkjames' || activeId === 'raven');
        }
    }

    function shiftLogoOutOfWay() {
        if (!heroContainer) return;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (vw <= 768) {
            // On mobile, push the Sun-Tree Logo & RETROCANOPY wordmark cleanly below the top utility bar (Music + Owner Hub / Sign In)
            const mobileShiftY = vh < 700 ? 32 : 42;
            const mobileScale = vh < 700 ? 0.64 : 0.70;
            heroContainer.style.setProperty('--logo-shift-y', `${mobileShiftY}px`);
            heroContainer.style.setProperty('--logo-shift-scale', `${mobileScale}`);
            heroContainer.classList.add('shifted-up');
            return;
        }
        const shiftPx = Math.max(-28, Math.min(-10, -Math.round(vh * 0.02)));
        const scaleVal = vh < 760 ? 0.76 : 0.82;
        heroContainer.style.setProperty('--logo-shift-y', `${shiftPx}px`);
        heroContainer.style.setProperty('--logo-shift-scale', `${scaleVal}`);
        heroContainer.classList.add('shifted-up');
    }

    /**
     * After James introduces the website & his friends:
     * 1) James sips his drink
     * 2) James walks off-screen to the right while the 4 friends walk to fill the space he left proportionately
     * 3) Once they are standing proportionately in their 4-character spots, they introduce themselves!
     */
    function sipAndWalkAwayThenRepositionFriends(onComplete) {
        if (jamesHasExited || isTransitioningExit) return;
        isTransitioningExit = true;

        // 1. James takes a sip of his drink first!
        showJamesFrame('sip');

        setTimeout(() => {
            jamesHasExited = true;
            computeTargetPositions(true);

            const james = crewActors.james;
            if (james) {
                james.arrived = false;
            }
            friendsOnlyOrder.forEach((id) => {
                const actor = crewActors[id];
                if (!actor) return;
                if (Math.abs(actor.targetX - actor.posX) > 4) {
                    actor.arrived = false;
                    setActorFacing(id, actor.targetX < actor.posX);
                } else {
                    actor.arrived = true;
                    setActorFacing(id, false);
                    setActorPose(id, 'idle');
                }
            });

            let lastExitTime = performance.now();
            let exitStepTimer = 0;
            const exitSpeed = Math.max(195, Math.min(245, window.innerWidth * 0.16));
            const repositionSpeed = Math.max(135, Math.min(175, window.innerWidth * 0.11));

            function stepExitAndFill(now) {
                if (sequenceComplete && !isTransitioningExit) return;
                const dt = Math.min((now - lastExitTime) / 1000, 0.08);
                lastExitTime = now;
                exitStepTimer += dt * 1000;
                const advanceWalkFrame = exitStepTimer >= STEP_DURATION;
                if (advanceWalkFrame) exitStepTimer = 0;

                let allDone = true;

                // Walk James off-screen to the right
                if (james && !james.arrived) {
                    james.posX += exitSpeed * dt;
                    if (advanceWalkFrame) {
                        james.walkFrame++;
                        showJamesFrame(jamesWalkCycle[james.walkFrame % jamesWalkCycle.length]);
                    }
                    james.el.style.transform = `translate3d(${james.posX.toFixed(1)}px, 0, 0)`;
                    if (james.posX >= window.innerWidth + 80) {
                        james.arrived = true;
                        james.el.style.opacity = '0';
                        james.el.style.pointerEvents = 'none';
                    } else {
                        allDone = false;
                    }
                }

                // Walk the 4 friends to fill the space James left so they stand proportionately
                friendsOnlyOrder.forEach((id) => {
                    const actor = crewActors[id];
                    if (!actor || actor.arrived) return;
                    const diff = actor.targetX - actor.posX;
                    const stepDist = repositionSpeed * dt;
                    if (Math.abs(diff) <= stepDist) {
                        actor.posX = actor.targetX;
                        actor.arrived = true;
                        setActorFacing(id, false);
                        setActorPose(id, 'idle');
                    } else {
                        allDone = false;
                        actor.posX += Math.sign(diff) * stepDist;
                        if (advanceWalkFrame) {
                            actor.walkFrame++;
                            setActorPose(id, friendWalkCycle[actor.walkFrame % friendWalkCycle.length]);
                        }
                    }
                    actor.el.style.transform = `translate3d(${actor.posX.toFixed(1)}px, 0, 0)`;
                });

                if (allDone) {
                    isTransitioningExit = false;
                    if (onComplete) onComplete();
                } else {
                    requestAnimationFrame(stepExitAndFill);
                }
            }

            requestAnimationFrame(stepExitAndFill);
        }, 850);
    }

    /**
     * Shared AudioContext + Audible 16-Bit Sabotage BOOM Sound + Soft Lofi Study Beats Engine
     * Persists Lofi state in sessionStorage so music continues across pages.
     */
    let lofiCtx = null;
    let lofiMasterGain = null;
    let lofiLoopTimer = null;
    let lofiStarted = false;
    let lofiMuted = sessionStorage.getItem('rc_lofi_muted') === '1';

    // Detect browser Reload vs. Returning to Home from another internal page (e.g. Arcade / Store) right away
    // so that #intro-title-audio NEVER starts playing when returning to the Home screen!
    const navEntries = (window.performance && performance.getEntriesByType) ? performance.getEntriesByType('navigation') : [];
    const navType = navEntries.length > 0 ? navEntries[0].type : ((window.performance && performance.navigation && performance.navigation.type === 1) ? 'reload' : 'navigate');
    const isReload = navType === 'reload';
    const isBackForward = navType === 'back_forward';
    const cameFromInternalPage = Boolean(isAnyUserLoggedIn() || window.__rcSkipIntroOnLoad);
    if (cameFromInternalPage) {
        window.__rcIsLoggedIn = isAnyUserLoggedIn();
        window.__rcSkipIntroOnLoad = true;
        sequenceComplete = true;
        inPrologue = false;
    }

    let introStartPerfNow = performance.now();
    let state = cameFromInternalPage ? 'GREETING' : 'LOGO_ZOOM_OUT';
    let cinemaSwellPlayed = false;
    let introHtmlAudioStarted = false;
    let nativeIntroAudioActive = false;
    let nativeLofiAudioActive = false;
    let introTransitionScheduled = false;
    let introTransitionTimer = null;
    let introCraneTimer = null;
    const introTitleAudioEl = document.getElementById('intro-title-audio');
    const synJourneyAudioEl = document.getElementById('syn-journey-audio');
    const cupBoomAudioEl = document.getElementById('cup-boom-audio');
    const lofiLoopAudioEl = document.getElementById('lofi-loop-audio');
    const typeTickAudioEl = document.getElementById('type-tick-audio');

    function triggerNativeServerAudio(cmd) {
        if (!IS_LOCAL_DEV_SERVER) return;
        try {
            fetch('/api/audio?cmd=' + encodeURIComponent(cmd) + '&t=' + Date.now(), {
                method: 'GET',
                cache: 'no-store',
                keepalive: true
            }).catch(() => {});
        } catch (_) {}
    }

    window.addEventListener('pagehide', () => {
        if (IS_LOCAL_DEV_SERVER && (nativeIntroAudioActive || nativeLofiAudioActive)) {
            try {
                if (navigator.sendBeacon) {
                    navigator.sendBeacon('/api/audio?cmd=stop');
                } else {
                    triggerNativeServerAudio('stop');
                }
            } catch (_) {}
        }
    });

    // Pre-allocated 4-voice HTML5 Audio pool for instant character typing ticks
    const typeTickPool = [];
    let typeTickPoolIdx = 0;
    for (let i = 0; i < 4; i++) {
        try {
            const tickAudio = (i === 0 && typeTickAudioEl) ? typeTickAudioEl : new Audio('assets/type_tick.wav?v=36');
            tickAudio.preload = i === 0 ? 'auto' : 'none';
            tickAudio.volume = 0.72;
            typeTickPool.push(tickAudio);
        } catch (_) {}
    }

    // Lazy-loaded 13-Scene British Gentleman Butler Neural Voice Pool for Syn (assets/voice/syn_0.wav .. syn_12.wav)
    // Not preloaded at 0.0s because syn_journey.wav already mixes all of Synth's voice lines!
    const synVoicePool = [];
    let activeSynVoiceAudio = null;
    let holoJourneyStartPerfNow = 0;
    let holoGlitchTimer = null;
    let crewWalkInOutroTimer = null;
    let crewWalkedInForSyn = false;
    let crewWalkAlongsideRaf = null;
    let turntableActive = false;
    let turntableSlideProg = 0;
    let turntableAngle = Math.PI * 2;
    let turntableTargetAngle = 0;
    let turntableFinaleSpinTimer = null;
    let tvStaticCtx = null;
    let tvStaticImgData = null;
    let shutteredStaticCtx = null;
    let owlPoseCueTimer = null;
    for (let i = 0; i < 13; i++) {
        try {
            const voiceFile = (i === 8 && TEASER_COMING_SOON_MODE) ? 'assets/voice/syn_8_teaser.wav?v=102' : `assets/voice/syn_${i}.wav?v=88`;
            const vAudio = new Audio(voiceFile);
            vAudio.preload = 'none';
            vAudio.volume = 1.0;
            synVoicePool.push(vAudio);
        } catch (_) {}
    }
    syncTeaserModePrologueState();

    function playSynVoiceLine(sceneIdx, isManualSkip = false) {
        if (!isManualSkip) {
            // During normal continuous playback, Syn's spoken British Gentleman Butler voice is already mixed
            // directly into assets/syn_journey.wav (played by synJourneyAudioEl or prebuiltIntroAudio fallback)!
            if (synJourneyAudioEl && !synJourneyAudioEl.paused && !synJourneyAudioEl.muted) return;
            if (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio._playingSynFallback) return;
            if (nativeIntroAudioActive) return;
            tryStartSynJourneyAudio(false);
            if (synJourneyAudioEl && !synJourneyAudioEl.paused && !synJourneyAudioEl.muted) return;
            if (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio._playingSynFallback) return;
        }
        stopSynVoiceLine(false);
        const stepObj = prologueSteps[sceneIdx];
        if (isManualSkip && synJourneyAudioEl && stepObj && typeof stepObj.audioStartSec === 'number') {
            try {
                synJourneyAudioEl.muted = false;
                synJourneyAudioEl.volume = 0.95;
                synJourneyAudioEl.currentTime = stepObj.audioStartSec;
                const p = synJourneyAudioEl.play();
                if (p && typeof p.then === 'function') {
                    p.then(() => {
                        if (nativeIntroAudioActive) {
                            nativeIntroAudioActive = false;
                            triggerNativeServerAudio('stop');
                        }
                    }).catch(() => {
                        if (IS_LOCAL_DEV_SERVER) {
                            nativeIntroAudioActive = true;
                            triggerNativeServerAudio(`synvoice${sceneIdx}`);
                        }
                    });
                    return;
                }
            } catch (_) {}
        }
        const voiceEl = synVoicePool[sceneIdx];
        if (voiceEl) {
            try {
                activeSynVoiceAudio = voiceEl;
                voiceEl.muted = false;
                voiceEl.volume = 1.0;
                voiceEl.currentTime = 0;
                const p = voiceEl.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        if (IS_LOCAL_DEV_SERVER) {
                            nativeIntroAudioActive = true;
                            triggerNativeServerAudio(`synvoice${sceneIdx}`);
                        }
                    });
                }
                return;
            } catch (_) {}
        }
        if (IS_LOCAL_DEV_SERVER) {
            nativeIntroAudioActive = true;
            triggerNativeServerAudio(`synvoice${sceneIdx}`);
        }
    }

    function stopSynVoiceLine(stopServer = true) {
        if (activeSynVoiceAudio) {
            try {
                activeSynVoiceAudio.pause();
                activeSynVoiceAudio.currentTime = 0;
            } catch (_) {}
            activeSynVoiceAudio = null;
        }
        synVoicePool.forEach((v) => {
            try {
                if (!v.paused) {
                    v.pause();
                    v.currentTime = 0;
                }
            } catch (_) {}
        });
        if (stopServer && nativeIntroAudioActive) {
            triggerNativeServerAudio('stop');
        }
    }

    const khTracks = [
        { title: 'DEARLY BELOVED', src: 'assets/dearly_beloved.mp3?v=79', serverCmd: 'kh_track0' },
        { title: 'SANCTUARY', src: 'assets/kh_sanctuary.mp3?v=79', serverCmd: 'kh_track1' },
        { title: 'SUNSET', src: 'assets/kh_sunset.mp3?v=79', serverCmd: 'kh_track2' }
    ];
    let currentKhTrackIdx = parseInt(sessionStorage.getItem('rc_kh_track') || '0', 10);
    if (isNaN(currentKhTrackIdx) || currentKhTrackIdx < 0 || currentKhTrackIdx >= khTracks.length) {
        currentKhTrackIdx = 0;
    }
    const khMusicWidget = document.getElementById('kh-music-widget');
    const khTrackOptionBtns = document.querySelectorAll('.kh-track-option');

    function updateLofiButtonUI() {
        if (!lofiMusicBtn) return;
        const isPlaying = lofiStarted && !lofiMuted;
        lofiMusicBtn.classList.toggle('playing', isPlaying);
        lofiMusicBtn.classList.toggle('muted', lofiMuted);
        const curTrack = khTracks[currentKhTrackIdx] || khTracks[0];
        if (lofiMusicLabel) {
            lofiMusicLabel.textContent = lofiMuted ? 'MUSIC: OFF' : curTrack.title;
        }
        khTrackOptionBtns.forEach((optBtn) => {
            const val = optBtn.getAttribute('data-kh-track');
            const isActive = lofiMuted ? (val === 'off') : (String(currentKhTrackIdx) === val);
            optBtn.classList.toggle('active', isActive);
        });
    }

    let isAudioUnlocked = false;
    let synPrimedForAutoplay = false;
    let lofiPrimedForAutoplay = false;
    let introFadeTimer = null;
    let decodedIntroBuffer = null;
    let decodedSynJourneyBuffer = null;
    let activeWebAudioFallbackSource = null;
    let activeWebAudioFallbackGain = null;
    let activeWebAudioFallbackMode = null;

    const audioUnlockVectors = [
        'click', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup',
        'touchstart', 'touchend'
    ];

    function removeAudioUnlockListeners() {
        audioUnlockVectors.forEach((evt) => {
            window.removeEventListener(evt, unlockAudioOnce, true);
            window.removeEventListener(evt, unlockAudioOnce, false);
            document.removeEventListener(evt, unlockAudioOnce, true);
        });
    }

    function stopWebAudioBufferFallback() {
        if (activeWebAudioFallbackSource) {
            try { activeWebAudioFallbackSource.stop(); } catch (_) {}
            try { activeWebAudioFallbackSource.disconnect(); } catch (_) {}
            activeWebAudioFallbackSource = null;
        }
        if (activeWebAudioFallbackGain) {
            try { activeWebAudioFallbackGain.disconnect(); } catch (_) {}
            activeWebAudioFallbackGain = null;
        }
        activeWebAudioFallbackMode = null;
    }

    function startWebAudioBufferFallback(mode, offsetSec = 0) {
        const ctx = ensureLofiAudioContext();
        if (!ctx || ctx.state !== 'running') return false;
        const buf = (mode === 'intro') ? decodedIntroBuffer : (mode === 'syn') ? decodedSynJourneyBuffer : null;
        if (!buf) return false;
        if (activeWebAudioFallbackMode === mode && activeWebAudioFallbackSource) return true;
        stopWebAudioBufferFallback();
        try {
            const clampedOffset = Math.max(0, Math.min(buf.duration - 0.05, offsetSec));
            const src = ctx.createBufferSource();
            const g = ctx.createGain();
            src.buffer = buf;
            g.gain.setValueAtTime(mode === 'intro' ? 0.88 : 0.95, ctx.currentTime);
            src.connect(g);
            g.connect(ctx.destination);
            src.start(0, clampedOffset);
            activeWebAudioFallbackSource = src;
            activeWebAudioFallbackGain = g;
            activeWebAudioFallbackMode = mode;
            src.onended = () => {
                if (activeWebAudioFallbackSource === src) {
                    activeWebAudioFallbackSource = null;
                    activeWebAudioFallbackMode = null;
                }
            };
            return true;
        } catch (_) {
            return false;
        }
    }

    function preloadWebAudioDecodedBuffers() {
        // Do not fetch multi-megabyte WAV files a second time at 0.0s so #intro-title-audio gets 100% mobile bandwidth priority
    }

    const tapForAudioPromptEl = document.getElementById('tap-for-audio-prompt');
    let tapForAudioDismissed = false;
    let lastAudioUnlockClickTime = 0;
    let introPlayPending = false;
    let introGestureSynced = false;
    let synPlayPending = false;
    let synGestureSynced = false;

    function isHtmlAudioTrulyPlayingUnmuted() {
        const introVid = document.getElementById('rc-cinema-intro-video');
        if (introVid && !introVid.paused && !introVid.muted && introVid.currentTime > 0.01) return true;
        if (window.__rcEarlyIntroSource) return true;
        if (nativeIntroAudioActive || nativeLofiAudioActive) return true;
        if (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio.currentTime > 0.02) return true;
        if (synJourneyAudioEl && !synJourneyAudioEl.paused && !synJourneyAudioEl.muted && synJourneyAudioEl.currentTime > 0.02) return true;
        if (lofiFallbackAudio && !lofiFallbackAudio.paused && !lofiFallbackAudio.muted && lofiFallbackAudio.currentTime > 0.02) return true;
        return false;
    }

    function dismissTapForAudioPrompt() {
        tapForAudioDismissed = true;
        if (tapForAudioPromptEl) {
            tapForAudioPromptEl.classList.remove('visible');
            tapForAudioPromptEl.classList.add('hidden');
        }
    }

    function updateTapForAudioPrompt() {
        if (window.__rcSkipIntroOnLoad || sequenceComplete || tapForAudioDismissed || isHtmlAudioTrulyPlayingUnmuted()) {
            dismissTapForAudioPrompt();
            return;
        }
        if (tapForAudioPromptEl) {
            tapForAudioPromptEl.classList.remove('hidden');
            tapForAudioPromptEl.classList.add('visible');
        }
    }

    if (tapForAudioPromptEl) {
        tapForAudioPromptEl.addEventListener('click', (e) => {
            e.stopPropagation();
            lastAudioUnlockClickTime = performance.now();
            dismissTapForAudioPrompt();
            unlockAudioOnce(e);
        });
    }

    // Show "TAP FOR AUDIO" if unmuted autoplay is blocked by the browser at 250ms, and dismiss automatically the instant audio plays or user taps
    setTimeout(updateTapForAudioPrompt, 250);

    function isAnyStageAudioPlayingUnmuted() {
        if (isHtmlAudioTrulyPlayingUnmuted()) {
            dismissTapForAudioPrompt();
        }
        if (state === 'LOGO_ZOOM_OUT' && !inPrologue && !sequenceComplete) {
            const introVid = document.getElementById('rc-cinema-intro-video');
            return Boolean(
                (introVid && !introVid.paused && !introVid.muted) ||
                (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted) ||
                activeWebAudioFallbackMode === 'intro' ||
                nativeIntroAudioActive
            );
        }
        if (inPrologue && !sequenceComplete) {
            return Boolean(
                (synJourneyAudioEl && !synJourneyAudioEl.paused && !synJourneyAudioEl.muted) ||
                (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio._playingSynFallback) ||
                activeWebAudioFallbackMode === 'syn' ||
                nativeIntroAudioActive
            );
        }
        if (sequenceComplete) {
            return Boolean(
                lofiMuted ||
                (lofiFallbackAudio && !lofiFallbackAudio.paused && !lofiFallbackAudio.muted) ||
                (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio._playingLofiFallback) ||
                nativeLofiAudioActive
            );
        }
        return false;
    }

    function primeHtmlAudioElementsOnGesture() {
        // IMPORTANT FOR MOBILE: Never call .play() on secondary <audio> elements while #rc-cinema-intro-video is playing,
        // because Android Chrome and iOS Safari only allow 1 active media session at a time and will pause the video!
        if (cupBoomAudioEl) {
            try {
                cupBoomAudioEl.muted = false;
                cupBoomAudioEl.volume = 0.82;
            } catch (_) {}
        }
        if (synJourneyAudioEl) {
            try {
                synJourneyAudioEl.muted = false;
                synJourneyAudioEl.volume = 0.95;
            } catch (_) {}
        }
        if (lofiLoopAudioEl) {
            try {
                lofiLoopAudioEl.muted = lofiMuted;
                lofiLoopAudioEl.volume = lofiMuted ? 0 : 0.16;
            } catch (_) {}
        }
    }

    function tryStartIntroHtmlAudio(isUserGesture = false) {
        if (window.__rcSkipIntroOnLoad || sequenceComplete || inPrologue || state !== 'LOGO_ZOOM_OUT') return;
        const introVidSync = document.getElementById('rc-cinema-intro-video');

        // If the <video> element is already playing unmuted, we're done!
        if (introVidSync && !introVidSync.paused && !introVidSync.muted && introVidSync.currentTime > 0.01) {
            introHtmlAudioStarted = true;
            dismissTapForAudioPrompt();
            stopWebAudioBufferFallback();
            return;
        }

        // On direct user gesture (e.g., tapping "TAP FOR AUDIO" on mobile or desktop),
        // unmute #rc-cinema-intro-video directly WITHOUT resetting currentTime = 0 and WITHOUT starting a competing <audio> element!
        // This guarantees iOS Safari & Android Chrome never pause the video when enabling audio.
        if (isUserGesture && introVidSync) {
            introGestureSynced = true;
            introHtmlAudioStarted = true;
            dismissTapForAudioPrompt();
            stopWebAudioBufferFallback();
            if (nativeIntroAudioActive) {
                nativeIntroAudioActive = false;
                triggerNativeServerAudio('stop');
            }
            if (prebuiltIntroAudio) {
                try {
                    prebuiltIntroAudio.pause();
                    prebuiltIntroAudio.muted = true;
                } catch (_) {}
            }
            try {
                introVidSync.muted = false;
                introVidSync.volume = 0.92;
                const vp = introVidSync.play();
                if (vp && typeof vp.catch === 'function') {
                    vp.catch(() => {
                        // If unmuting the <video> was rejected, keep the video playing and fall back to prebuiltIntroAudio
                        try {
                            introVidSync.muted = true;
                            introVidSync.play().catch(() => {});
                        } catch (_) {}
                        if (prebuiltIntroAudio) {
                            try {
                                prebuiltIntroAudio.muted = false;
                                prebuiltIntroAudio.volume = 0.92;
                                if (introVidSync.currentTime > 0.1) {
                                    prebuiltIntroAudio.currentTime = introVidSync.currentTime;
                                }
                                prebuiltIntroAudio.play().catch(() => {});
                            } catch (_) {}
                        }
                    });
                }
            } catch (_) {}
            return;
        }

        // Non-gesture check: if prebuiltIntroAudio is already playing unmuted, keep it
        if (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio.currentTime > 0.01) {
            introHtmlAudioStarted = true;
            dismissTapForAudioPrompt();
            stopWebAudioBufferFallback();
            return;
        }
        updateTapForAudioPrompt();
    }

    function tryStartSynJourneyAudio(isUserGesture = false) {
        if (!inPrologue || sequenceComplete) return;
        const synAlreadyPlaying =
            (synJourneyAudioEl && !synJourneyAudioEl.paused && !synJourneyAudioEl.muted) ||
            (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio.muted && prebuiltIntroAudio._playingSynFallback);
        if (synAlreadyPlaying) return;
        // NEVER interrupt an in-flight play() request!
        if (synPlayPending) return;

        const elapsedPrologueSec = Math.max(0, (performance.now() - holoJourneyStartPerfNow) / 1000);
        const targetEl = (prebuiltIntroAudio && prebuiltIntroAudio._playingSynFallback) ? prebuiltIntroAudio : (synJourneyAudioEl || prebuiltIntroAudio);
        if (!targetEl) return;

        try {
            targetEl.muted = false;
            targetEl.volume = 0.95;
            if (!synGestureSynced && targetEl.readyState >= 2 && elapsedPrologueSec > 0.6 && Math.abs(targetEl.currentTime - elapsedPrologueSec) > 0.45) {
                synGestureSynced = true;
                try { targetEl.currentTime = elapsedPrologueSec; } catch (_) {}
            }
            synPlayPending = true;
            const p = targetEl.play();
            if (p && typeof p.then === 'function') {
                p.then(() => {
                    synPlayPending = false;
                    dismissTapForAudioPrompt();
                    stopWebAudioBufferFallback();
                    if (nativeIntroAudioActive) {
                        nativeIntroAudioActive = false;
                        triggerNativeServerAudio('stop');
                    }
                }).catch((err) => {
                    synPlayPending = false;
                    // If synJourneyAudioEl was blocked by mobile single-element autoplay policy (NotAllowedError),
                    // only hand off to prebuiltIntroAudio (#intro-title-audio) if it was already unlocked at t = 0.0s!
                    if (targetEl === synJourneyAudioEl && prebuiltIntroAudio && introHtmlAudioStarted && (!err || err.name === 'NotAllowedError')) {
                        try {
                            prebuiltIntroAudio._playingSynFallback = true;
                            const synSrc = synJourneyAudioEl.getAttribute('src') || 'assets/syn_journey.wav?v=93';
                            if (!prebuiltIntroAudio.src || prebuiltIntroAudio.src.indexOf('syn_journey.wav') === -1) {
                                prebuiltIntroAudio.src = synSrc;
                            }
                            prebuiltIntroAudio.loop = false;
                            prebuiltIntroAudio.muted = false;
                            prebuiltIntroAudio.volume = 0.95;
                            synPlayPending = true;
                            const p2 = prebuiltIntroAudio.play();
                            if (p2 && typeof p2.then === 'function') {
                                p2.then(() => {
                                    synPlayPending = false;
                                    dismissTapForAudioPrompt();
                                    stopWebAudioBufferFallback();
                                }).catch(() => {
                                    prebuiltIntroAudio._playingSynFallback = false;
                                    synPlayPending = false;
                                });
                            } else {
                                synPlayPending = false;
                            }
                        } catch (_) {
                            prebuiltIntroAudio._playingSynFallback = false;
                            synPlayPending = false;
                        }
                    } else if (IS_LOCAL_DEV_SERVER && !nativeIntroAudioActive && (!err || err.name === 'NotAllowedError')) {
                        nativeIntroAudioActive = true;
                        triggerNativeServerAudio('syn');
                    }
                });
            } else {
                synPlayPending = false;
            }
        } catch (_) {
            synPlayPending = false;
        }
    }

    function ensureLofiAudioContext() {
        if (!lofiCtx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            lofiCtx = new AudioCtx();
            lofiMasterGain = lofiCtx.createGain();
            lofiMasterGain.gain.setValueAtTime(0.0001, lofiCtx.currentTime);
            lofiMasterGain.connect(lofiCtx.destination);

            lofiCtx.onstatechange = () => {
                if (lofiCtx.state === 'running') {
                    isAudioUnlocked = true;
                    if (nativeLofiAudioActive) {
                        nativeLofiAudioActive = false;
                        triggerNativeServerAudio('stop');
                    }
                    if (!nativeIntroAudioActive && state === 'LOGO_ZOOM_OUT' && typeof playIntroAudio === 'function') {
                        playIntroAudio();
                    }
                    if (inPrologue && !sequenceComplete) {
                        tryStartSynJourneyAudio(false);
                    }
                    if (lofiStarted && lofiMasterGain && !lofiMuted) {
                        lofiMasterGain.gain.cancelScheduledValues(lofiCtx.currentTime);
                        lofiMasterGain.gain.linearRampToValueAtTime(0.14, lofiCtx.currentTime + 0.6);
                    }
                }
            };
        }
        if (lofiCtx.state === 'suspended') {
            lofiCtx.resume().catch(() => {});
        }
        return lofiCtx;
    }

    // Automatically trigger & unlock AudioContext + HTML5 <audio> on any sensor, lifecycle, hover, or user event
    let lastHoverAudioUnlockAttempt = 0;
    const unlockAudioOnce = (e) => {
        const isDirectGesture = Boolean(
            e && (e.type === 'click' || e.type === 'touchstart' || e.type === 'touchend' || e.type === 'pointerdown' || e.type === 'mousedown' || e.type === 'keydown')
        );
        if (isDirectGesture && !tapForAudioDismissed) {
            lastAudioUnlockClickTime = performance.now();
            dismissTapForAudioPrompt();
        }
        if (e && (e.type === 'pointermove' || e.type === 'mousemove' || e.type === 'pointerover' || e.type === 'mouseover' || e.type === 'wheel' || e.type === 'deviceorientation' || e.type === 'devicemotion')) {
            const nowMs = performance.now();
            if (nowMs - lastHoverAudioUnlockAttempt < 120) return;
            lastHoverAudioUnlockAttempt = nowMs;
        }
        primeHtmlAudioElementsOnGesture();
        if (inPrologue && !sequenceComplete) {
            tryStartSynJourneyAudio(isDirectGesture);
        }
        if (sequenceComplete && !lofiMuted && lofiFallbackAudio && lofiFallbackAudio.paused) {
            try {
                lofiFallbackAudio.muted = false;
                lofiFallbackAudio.volume = 0.88;
                lofiFallbackAudio.play().catch(() => {});
            } catch (_) {}
        }
        if (state === 'LOGO_ZOOM_OUT' && !inPrologue && !sequenceComplete) {
            tryStartIntroHtmlAudio(isDirectGesture);
        }
        const ctx = ensureLofiAudioContext();
        if (ctx) {
            if (ctx.state === 'running') {
                isAudioUnlocked = true;
                if (nativeLofiAudioActive) {
                    nativeLofiAudioActive = false;
                    triggerNativeServerAudio('stop');
                }
                if (!nativeIntroAudioActive && state === 'LOGO_ZOOM_OUT' && typeof playIntroAudio === 'function') {
                    playIntroAudio();
                }
                if (inPrologue && !sequenceComplete) {
                    tryStartSynJourneyAudio(false);
                }
                if (lofiStarted && lofiMasterGain && !lofiMuted) {
                    lofiMasterGain.gain.cancelScheduledValues(ctx.currentTime);
                    lofiMasterGain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.6);
                }
                if (sequenceComplete && isAnyStageAudioPlayingUnmuted()) {
                    removeAudioUnlockListeners();
                }
            } else if (ctx.state === 'suspended') {
                ctx.resume().then(() => {
                    isAudioUnlocked = true;
                    if (nativeLofiAudioActive) {
                        nativeLofiAudioActive = false;
                        triggerNativeServerAudio('stop');
                    }
                    if (!nativeIntroAudioActive && state === 'LOGO_ZOOM_OUT' && typeof playIntroAudio === 'function') {
                        playIntroAudio();
                    }
                    if (inPrologue && !sequenceComplete) {
                        tryStartSynJourneyAudio(false);
                    }
                    if (lofiStarted && lofiMasterGain && !lofiMuted) {
                        lofiMasterGain.gain.cancelScheduledValues(ctx.currentTime);
                        lofiMasterGain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.6);
                    }
                }).catch(() => {});
            }
        }
    };
    audioUnlockVectors.forEach((evt) => {
        window.addEventListener(evt, unlockAudioOnce, { capture: true, passive: true });
        document.addEventListener(evt, unlockAudioOnce, { capture: true, passive: true });
    });

    if (introTitleAudioEl) {
        introTitleAudioEl.addEventListener('loadeddata', () => tryStartIntroHtmlAudio(false));
        introTitleAudioEl.addEventListener('canplay', () => tryStartIntroHtmlAudio(false));
        introTitleAudioEl.addEventListener('playing', () => {
            introHtmlAudioStarted = true;
        });
    }
    if (synJourneyAudioEl) {
        synJourneyAudioEl.addEventListener('canplay', () => {
            if (inPrologue && !sequenceComplete) {
                tryStartSynJourneyAudio(false);
            }
        });
    }

    // Check prompt visibility once after initial load without spamming non-gesture .play() calls
    setTimeout(() => {
        if (!sequenceComplete && !isAnyStageAudioPlayingUnmuted()) {
            updateTapForAudioPrompt();
        }
    }, 600);

    // Stagger background audio preloading so Title Screen logos & intro_theme.wav get 100% network priority at 0.0s!
    setTimeout(() => {
        if (synJourneyAudioEl && synJourneyAudioEl.preload === 'none') {
            try {
                synJourneyAudioEl.preload = 'auto';
                synJourneyAudioEl.load();
            } catch (_) {}
        }
    }, 1200);
    setTimeout(() => {
        if (lofiLoopAudioEl && lofiLoopAudioEl.preload === 'none') {
            try {
                lofiLoopAudioEl.preload = 'auto';
                lofiLoopAudioEl.load();
            } catch (_) {}
        }
        if (synVoicePool[8]) {
            try {
                synVoicePool[8].preload = 'auto';
                synVoicePool[8].load();
            } catch (_) {}
        }
    }, 3500);

    /**
     * Bind directly to pre-rendered disk WAV assets so zero main-thread blocking occurs at startup
     */
    let prebuiltIntroAudio = null;
    let prebuiltBoomAudio = null;
    let prebuiltBoomBuffer = null;
    let lofiFallbackAudio = null;
    let introGain = null;

    function buildIntroAssets() {
        if (introTitleAudioEl) {
            prebuiltIntroAudio = introTitleAudioEl;
            if (cameFromInternalPage || window.__rcSkipIntroOnLoad) {
                try {
                    prebuiltIntroAudio.pause();
                    prebuiltIntroAudio.muted = true;
                    prebuiltIntroAudio.volume = 0;
                } catch (_) {}
            } else {
                prebuiltIntroAudio.muted = false;
                prebuiltIntroAudio.volume = 0.88;
            }
        } else {
            try {
                prebuiltIntroAudio = new Audio('assets/intro_theme.mp3?v=283');
                prebuiltIntroAudio.muted = Boolean(cameFromInternalPage || window.__rcSkipIntroOnLoad);
                prebuiltIntroAudio.volume = (cameFromInternalPage || window.__rcSkipIntroOnLoad) ? 0 : 0.88;
                prebuiltIntroAudio.preload = (cameFromInternalPage || window.__rcSkipIntroOnLoad) ? 'none' : 'auto';
            } catch (_) {}
        }
    }

    function buildBoomAssets() {
        if (cupBoomAudioEl) {
            prebuiltBoomAudio = cupBoomAudioEl;
            prebuiltBoomAudio.muted = false;
            prebuiltBoomAudio.volume = 0.82;
        } else {
            try {
                prebuiltBoomAudio = new Audio('assets/cup_boom.wav?v=36');
                prebuiltBoomAudio.muted = false;
                prebuiltBoomAudio.volume = 0.82;
                prebuiltBoomAudio.preload = 'auto';
            } catch (_) {}
        }
    }

    function buildLofiFallbackAssets() {
        if (lofiLoopAudioEl) {
            lofiFallbackAudio = lofiLoopAudioEl;
            lofiFallbackAudio.loop = true;
            lofiFallbackAudio.volume = lofiMuted ? 0 : 0.16;
        } else {
            try {
                lofiFallbackAudio = new Audio('assets/lofi_loop.wav?v=36');
                lofiFallbackAudio.loop = true;
                lofiFallbackAudio.volume = lofiMuted ? 0 : 0.16;
                lofiFallbackAudio.preload = 'auto';
            } catch (_) {}
        }
    }

    buildIntroAssets();
    buildBoomAssets();
    buildLofiFallbackAssets();
    ensureLofiAudioContext();
    preloadWebAudioDecodedBuffers();

    /**
     * Crisp upward wind-whoosh right as Dark James releases the Glitch cup
     */
    function playCupThrowWhoosh() {
        const ctx = ensureLofiAudioContext();
        if (!ctx || ctx.state !== 'running') return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.28);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
    }

    /**
     * Audible, calibrated BOOM aligned to the exact frame the Glitch cup hits the 'O' (p >= 0.96)
     * Plays BOTH the preloaded HTML5 WAV (assets/cup_boom.wav) AND Web Audio multi-band impact synthesis
     */
    function playSabotageBoomSound() {
        let htmlBoomAttempted = false;
        // 1. Always trigger the HTML5 <audio> boom track (assets/cup_boom.wav) for guaranteed output
        if (prebuiltBoomAudio) {
            try {
                htmlBoomAttempted = true;
                prebuiltBoomAudio.muted = false;
                prebuiltBoomAudio.volume = 0.82;
                prebuiltBoomAudio.currentTime = 0;
                const playPromise = prebuiltBoomAudio.play();
                if (playPromise && typeof playPromise.catch === 'function') {
                    playPromise.catch(() => {
                        triggerNativeServerAudio('boom');
                    });
                }
            } catch (_) {
                triggerNativeServerAudio('boom');
            }
        }
        if (!htmlBoomAttempted && !isAudioUnlocked) {
            triggerNativeServerAudio('boom');
        }

        // 2. Simultaneously fire live Web Audio multi-oscillator impact punch + noise burst
        const ctx = ensureLofiAudioContext();
        if (ctx && ctx.state === 'running') {
            try {
                const now = ctx.currentTime;

                // Live mid-bass & neon-arc impact oscillators for unmistakable speaker punch
                const subOsc = ctx.createOscillator();
                const subGain = ctx.createGain();
                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(185, now);
                subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.48);
                subGain.gain.setValueAtTime(0.52, now);
                subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
                subOsc.connect(subGain);
                subGain.connect(ctx.destination);
                subOsc.start(now);
                subOsc.stop(now + 0.56);

                const punchOsc = ctx.createOscillator();
                const punchGain = ctx.createGain();
                punchOsc.type = 'sawtooth';
                punchOsc.frequency.setValueAtTime(320, now);
                punchOsc.frequency.exponentialRampToValueAtTime(58, now + 0.36);
                punchGain.gain.setValueAtTime(0.38, now);
                punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.40);
                punchOsc.connect(punchGain);
                punchGain.connect(ctx.destination);
                punchOsc.start(now);
                punchOsc.stop(now + 0.42);
            } catch (_) {}
        }
    }

    /**
     * Faint Character Dialogue Typing Sound Engine
     * Uses HTML5 4-voice Audio pool (assets/type_tick.wav), Web Audio buffer click, and native server fallback
     */
    let typingClickBuffer = null;
    function getTypingClickBuffer(ctx) {
        if (typingClickBuffer) return typingClickBuffer;
        const sampleRate = ctx.sampleRate || 44100;
        const duration = 0.016; // 16ms soft mechanical click
        const numSamples = Math.floor(sampleRate * duration);
        typingClickBuffer = ctx.createBuffer(1, numSamples, sampleRate);
        const channel = typingClickBuffer.getChannelData(0);
        for (let i = 0; i < numSamples; i++) {
            const t = i / numSamples;
            const env = Math.exp(-t * 6.5) * Math.sin(t * Math.PI);
            const noise = (Math.random() * 2 - 1) * 0.35;
            const tone = Math.sin(2 * Math.PI * 1800 * (i / sampleRate));
            channel[i] = (tone * 0.65 + noise) * env;
        }
        return typingClickBuffer;
    }

    function playDialogueCharTick(char, charIndex) {
        if (char === ' ') return;
        if (!char || char.trim() === '') return;

        // 1. Trigger 4-voice HTML5 <audio> tick pool (assets/type_tick.wav) + native fallback if browser audio is locked
        if (typeTickPool.length > 0 && (typeof charIndex !== 'number' || charIndex % 2 === 0)) {
            try {
                const tickVoice = typeTickPool[typeTickPoolIdx % typeTickPool.length];
                typeTickPoolIdx++;
                tickVoice.muted = false;
                tickVoice.volume = 0.72;
                tickVoice.playbackRate = 0.94 + (char.charCodeAt(0) % 7) * 0.02;
                tickVoice.currentTime = 0;
                const p = tickVoice.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        if (!inPrologue && !nativeIntroAudioActive && (typeof charIndex !== 'number' || charIndex % 4 === 0)) {
                            triggerNativeServerAudio('tick');
                        }
                    });
                }
            } catch (_) {}
        }

        // 2. Also trigger Web Audio micro-click when AudioContext is running
        const ctx = ensureLofiAudioContext();
        if (!ctx || ctx.state !== 'running') return;
        try {
            const buf = getTypingClickBuffer(ctx);
            const src = ctx.createBufferSource();
            src.buffer = buf;

            // Micro-pitch jitter + Math.random() subtle variation to prevent audio fatigue
            const basePitch = 0.94 + (char.charCodeAt(0) % 7) * 0.02;
            const randomJitter = (Math.random() * 0.06 - 0.03);
            src.playbackRate.setValueAtTime(basePitch + randomJitter, ctx.currentTime);

            const tickFilter = ctx.createBiquadFilter();
            tickFilter.type = 'lowpass';
            tickFilter.frequency.setValueAtTime(2600, ctx.currentTime);

            const tickGain = ctx.createGain();
            tickGain.gain.setValueAtTime(0.032, ctx.currentTime);
            tickGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.016);

            src.connect(tickFilter);
            tickFilter.connect(tickGain);
            // Connect directly to ctx.destination so typing ticks are audible BEFORE Lofi starts!
            tickGain.connect(ctx.destination);

            src.start(ctx.currentTime);
            src.stop(ctx.currentTime + 0.018);
            src.onended = () => {
                try {
                    src.disconnect();
                    tickFilter.disconnect();
                    tickGain.disconnect();
                } catch (_) {}
            };
        } catch (_) {}
    }

    let isLofiPlaying = false;
    let khVolumeFadeTimer = null;

    function rampDearlyBelovedVolume(targetVol, durationMs = 1800) {
        if (!lofiFallbackAudio) return;
        if (khVolumeFadeTimer) {
            clearInterval(khVolumeFadeTimer);
            khVolumeFadeTimer = null;
        }
        const startVol = typeof lofiFallbackAudio.volume === 'number' ? lofiFallbackAudio.volume : 0.22;
        const steps = Math.max(1, Math.round(durationMs / 60));
        let stepIdx = 0;
        khVolumeFadeTimer = setInterval(() => {
            stepIdx++;
            const prog = Math.min(1, stepIdx / steps);
            const nextVol = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * prog));
            try {
                if (!lofiMuted) {
                    lofiFallbackAudio.volume = nextVol;
                }
            } catch (_) {}
            if (prog >= 1) {
                clearInterval(khVolumeFadeTimer);
                khVolumeFadeTimer = null;
            }
        }, 60);
    }

    /**
     * Starts Kingdom Hearts' "Dearly Beloved" softly right at the moment Synth says "Hello, friend." (2.80s),
     * serving as the continuous background music throughout the entire cutscene intro with zero cuts!
     */
    function startDearlyBelovedCutsceneBed() {
        if (lofiMuted) return;
        // Dearly Beloved is already resampled to 24kHz mono and mixed directly into assets/syn_journey.wav
        // starting at 5.80s — ensure syn_journey.wav is playing rather than starting a second <audio> element on top of it!
        if (inPrologue && !sequenceComplete) {
            tryStartSynJourneyAudio(false);
            return;
        }
        if (lofiFallbackAudio) {
            try {
                lofiFallbackAudio.muted = false;
                lofiFallbackAudio.loop = true;
                if (lofiFallbackAudio.paused) {
                    lofiFallbackAudio.currentTime = 0;
                    lofiFallbackAudio.volume = 0.01;
                    const p = lofiFallbackAudio.play();
                    if (p && typeof p.then === 'function') {
                        p.then(() => {
                            rampDearlyBelovedVolume(0.24, 2400);
                        }).catch(() => {
                            if (IS_LOCAL_DEV_SERVER) {
                                nativeLofiAudioActive = true;
                                triggerNativeServerAudio('kh_soft');
                            }
                        });
                    } else {
                        rampDearlyBelovedVolume(0.24, 2400);
                    }
                } else {
                    rampDearlyBelovedVolume(0.24, 1200);
                }
            } catch (_) {
                if (IS_LOCAL_DEV_SERVER) {
                    nativeLofiAudioActive = true;
                    triggerNativeServerAudio('kh_soft');
                }
            }
        } else if (IS_LOCAL_DEV_SERVER) {
            nativeLofiAudioActive = true;
            triggerNativeServerAudio('kh_soft');
        }
    }

    function startSoftLofiMusic() {
        sessionStorage.setItem('rc_lofi_active', '1');
        if (lofiMusicBtn) {
            lofiMusicBtn.classList.add('visible');
            lofiMusicBtn.style.zIndex = '650';
        }
        ensureLofiAudioContext();
        lofiStarted = true;
        isLofiPlaying = true;
        updateLofiButtonUI();

        if (lofiMuted) return;

        // If "Dearly Beloved" is already playing from Synth's cutscene intro, DO NOT reset currentTime —
        // smoothly swell it to full volume (0.88) without any cuts!
        if (lofiFallbackAudio) {
            try {
                lofiFallbackAudio.muted = false;
                lofiFallbackAudio.loop = true;
                if (!lofiFallbackAudio.paused) {
                    rampDearlyBelovedVolume(0.88, 1800);
                } else {
                    // Only start from current position (or 0 if never started) and swell to full volume
                    lofiFallbackAudio.volume = Math.max(0.18, lofiFallbackAudio.volume || 0.24);
                    const p = lofiFallbackAudio.play();
                    if (p && typeof p.then === 'function') {
                        p.then(() => {
                            rampDearlyBelovedVolume(0.88, 1600);
                        }).catch(() => {
                            // If lofiFallbackAudio was not gesture-unlocked, reuse prebuiltIntroAudio which was unlocked at 0.0s!
                            if (prebuiltIntroAudio) {
                                try {
                                    prebuiltIntroAudio._playingSynFallback = false;
                                    prebuiltIntroAudio._playingLofiFallback = true;
                                    prebuiltIntroAudio.src = 'assets/dearly_beloved.mp3?v=80';
                                    prebuiltIntroAudio.loop = true;
                                    prebuiltIntroAudio.muted = false;
                                    prebuiltIntroAudio.volume = 0.88;
                                    prebuiltIntroAudio.play().catch(() => {});
                                } catch (_) {}
                            }
                            if (IS_LOCAL_DEV_SERVER) {
                                nativeLofiAudioActive = true;
                                triggerNativeServerAudio('kh_full');
                            }
                        });
                    } else {
                        rampDearlyBelovedVolume(0.88, 1600);
                    }
                }
            } catch (_) {
                if (IS_LOCAL_DEV_SERVER) {
                    nativeLofiAudioActive = true;
                    triggerNativeServerAudio('kh_full');
                }
            }
        }
        if (IS_LOCAL_DEV_SERVER && nativeLofiAudioActive) {
            triggerNativeServerAudio('kh_full');
        }
    }

    function selectKhTrack(trackIndexOrOff) {
        if (khVolumeFadeTimer) {
            clearInterval(khVolumeFadeTimer);
            khVolumeFadeTimer = null;
        }
        if (trackIndexOrOff === 'off') {
            lofiMuted = true;
            sessionStorage.setItem('rc_lofi_muted', '1');
            if (lofiFallbackAudio) {
                lofiFallbackAudio.muted = true;
                lofiFallbackAudio.pause();
            }
            if (nativeLofiAudioActive) {
                triggerNativeServerAudio('stop');
            }
            updateLofiButtonUI();
            return;
        }

        const nextIdx = Math.max(0, Math.min(khTracks.length - 1, Number(trackIndexOrOff) || 0));
        const trackChanged = (nextIdx !== currentKhTrackIdx);
        currentKhTrackIdx = nextIdx;
        sessionStorage.setItem('rc_kh_track', String(currentKhTrackIdx));
        lofiMuted = false;
        lofiStarted = true;
        isLofiPlaying = true;
        sessionStorage.setItem('rc_lofi_muted', '0');

        const trackObj = khTracks[currentKhTrackIdx];
        if (lofiFallbackAudio) {
            try {
                const currentSrcAttr = lofiFallbackAudio.getAttribute('src') || '';
                if (trackChanged || currentSrcAttr !== trackObj.src) {
                    lofiFallbackAudio.pause();
                    lofiFallbackAudio.setAttribute('src', trackObj.src);
                    lofiFallbackAudio.load();
                    lofiFallbackAudio.currentTime = 0;
                }
                lofiFallbackAudio.muted = false;
                lofiFallbackAudio.loop = true;
                lofiFallbackAudio.volume = 0.88;
                const p = lofiFallbackAudio.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(() => {
                        if (IS_LOCAL_DEV_SERVER) {
                            nativeLofiAudioActive = true;
                            triggerNativeServerAudio(trackObj.serverCmd);
                        }
                    });
                }
            } catch (_) {
                if (IS_LOCAL_DEV_SERVER) {
                    nativeLofiAudioActive = true;
                    triggerNativeServerAudio(trackObj.serverCmd);
                }
            }
        }
        if (IS_LOCAL_DEV_SERVER && nativeLofiAudioActive) {
            triggerNativeServerAudio(trackObj.serverCmd);
        }
        updateLofiButtonUI();
    }

    if (lofiMusicBtn) {
        lofiMusicBtn.addEventListener('click', () => {
            if (!lofiStarted) {
                selectKhTrack(currentKhTrackIdx);
                return;
            }
            // Cycle: Dearly Beloved (0) -> Sanctuary (1) -> Sunset (2) -> Music: Off -> Dearly Beloved (0)
            if (lofiMuted) {
                selectKhTrack(0);
            } else if (currentKhTrackIdx + 1 < khTracks.length) {
                selectKhTrack(currentKhTrackIdx + 1);
            } else {
                selectKhTrack('off');
            }
        });
    }

    khTrackOptionBtns.forEach((optBtn) => {
        optBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = optBtn.getAttribute('data-kh-track');
            if (val === 'off') {
                selectKhTrack('off');
            } else {
                selectKhTrack(parseInt(val, 10));
            }
            if (khMusicWidget) {
                khMusicWidget.classList.remove('menu-open');
            }
        });
    });

    // =========================================================================
    // FULL-SCREEN HOLOGRAM OWL BUTLER GAMING CULTURE SHIFT JOURNEY ENGINE
    // =========================================================================
    let holoCanvasActive = false;
    let holoCanvasRaf = null;
    let currentHoloEra = 0;
    let targetHoloEra = 0;
    let holoEraBlend = 0;
    let owlPosX = -260;
    let owlWalkRaf = null;
    let owlTalkTimer = null;
    let isOwlWalking = false;

    // 4-Act Emotional Cinematic Synth-Piano & Warm Analog Pad Score State
    let holoScoreNodes = null;

    const holoParticles = Array.from({ length: window.innerWidth <= 768 ? 24 : 36 }, (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        speed: 0.06 + Math.random() * 0.16,
        size: 1.8 + (i % 4) * 0.85,
        phase: Math.random() * Math.PI * 2
    }));

    const holoRainDrops = Array.from({ length: window.innerWidth <= 768 ? 95 : 150 }, () => ({
        x: Math.random(),
        y: Math.random(),
        len: 22 + Math.random() * 34,
        speed: 0.72 + Math.random() * 0.68,
        alpha: 0.18 + Math.random() * 0.28
    }));

    function startHoloEmotionalScore() {
        if (introFadeTimer) {
            clearInterval(introFadeTimer);
            introFadeTimer = null;
        }
        stopWebAudioBufferFallback();
        if (synJourneyAudioEl) {
            try { synJourneyAudioEl.currentTime = 0; } catch (_) {}
        }
        tryStartSynJourneyAudio(false);
    }

    function triggerHoloSceneChord(eraIdx) {
        // Kingdom Hearts "Dearly Beloved" is mixed directly into syn_journey.wav?v=89 with automatic voice ducking
        void eraIdx;
    }

    function stopHoloEmotionalScore(fadeSec = 1.2, stopWav = true) {
        if (stopWav) {
            stopWebAudioBufferFallback();
            if (prebuiltIntroAudio && prebuiltIntroAudio._playingSynFallback && !prebuiltIntroAudio.paused) {
                try {
                    prebuiltIntroAudio.pause();
                    prebuiltIntroAudio._playingSynFallback = false;
                } catch (_) {}
            }
            if (synJourneyAudioEl && !synJourneyAudioEl.paused) {
                let vol = synJourneyAudioEl.volume;
                const fadeTimer = setInterval(() => {
                    vol = Math.max(0, vol - 0.08);
                    try { synJourneyAudioEl.volume = vol; } catch (_) {}
                    if (vol <= 0) {
                        clearInterval(fadeTimer);
                        try {
                            synJourneyAudioEl.pause();
                            synJourneyAudioEl.currentTime = 0;
                        } catch (_) {}
                    }
                }, 70);
            }
            if (nativeIntroAudioActive) {
                nativeIntroAudioActive = false;
                triggerNativeServerAudio('stop_syn');
            }
        }
        if (!holoScoreNodes) return;
        const nodes = holoScoreNodes;
        holoScoreNodes = null;
        try {
            const now = nodes.ctx.currentTime;
            nodes.masterGain.gain.cancelScheduledValues(now);
            nodes.masterGain.gain.setValueAtTime(nodes.masterGain.gain.value, now);
            nodes.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
            setTimeout(() => {
                try {
                    nodes.padOscs.forEach((o) => o.stop());
                    nodes.rainSrc.stop();
                    nodes.masterGain.disconnect();
                } catch (_) {}
            }, Math.ceil(fadeSec * 1000) + 120);
        } catch (_) {}
    }

    function setOwlButlerPose(poseName) {
        if (!owlActorEl) return;
        const frames = owlActorEl.querySelectorAll('.owl-frame');
        let activeOwlImg = null;
        frames.forEach((img) => {
            const isAct = img.classList.contains(`frame-${poseName}`);
            img.classList.toggle('active', isAct);
            if (isAct) activeOwlImg = img;
        });
        const owlWrap = owlActorEl.querySelector('.holo-owl-sprite-wrap');
        if (owlWrap && activeOwlImg) {
            syncContainer3DVoxelAndMirror(owlWrap, owlActorEl, activeOwlImg);
        }
    }

    function startOwlTalkAnim(primaryPose = 'talk1') {
        stopOwlTalkAnim();
        setOwlButlerPose(primaryPose);
    }

    function stopOwlTalkAnim() {
        if (owlTalkTimer) {
            clearInterval(owlTalkTimer);
            owlTalkTimer = null;
        }
        setOwlButlerPose('idle');
    }

    function updateHoloEraPills(eraIdx) {
        const visualSlideIdx = Math.min(7, Math.max(0, eraIdx));
        if (holoTimelinePills) {
            holoTimelinePills.forEach((pill, idx) => {
                pill.classList.toggle('active', idx === visualSlideIdx);
                pill.classList.toggle('completed', idx < visualSlideIdx);
            });
        }
        if (holoEraSlides) {
            holoEraSlides.forEach((slide, idx) => {
                const isAct = idx === visualSlideIdx;
                slide.classList.toggle('active', isAct);
                if (isAct && stage3dDioramaReflectionEl) {
                    const bgImg = slide.style.backgroundImage;
                    if (bgImg) {
                        stage3dDioramaReflectionEl.style.backgroundImage = bgImg;
                    }
                }
            });
        }
    }

    function triggerHoloDramaticFlash(flashClass) {
        if (!holoDramaticFlash) return;
        holoDramaticFlash.classList.remove('flash-projector-ignite', 'flash-thunder-blackout', 'flash-golden-sunrise');
        void holoDramaticFlash.offsetWidth;
        if (flashClass) {
            holoDramaticFlash.classList.add(flashClass);
        }
    }

    function playHoloButlerSfx(mode) {
        const ctx = ensureLofiAudioContext();
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const now = ctx.currentTime;
            if (mode === 'beam_in') {
                // Stage 1: Sub-bass emitter capacitor charge (0.04s .. 0.65s)
                const subOsc = ctx.createOscillator();
                const subGain = ctx.createGain();
                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(42, now + 0.04);
                subOsc.frequency.exponentialRampToValueAtTime(118, now + 0.68);
                subGain.gain.setValueAtTime(0.0001, now);
                subGain.gain.linearRampToValueAtTime(0.08, now + 0.25);
                subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
                subOsc.connect(subGain);
                subGain.connect(ctx.destination);
                subOsc.start(now + 0.04);
                subOsc.stop(now + 0.75);

                // Stage 2: Stepped vector laser scanline sweep (0.55s .. 1.75s)
                [220, 329.63, 440, 587.33, 659.25, 880].forEach((freq, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    const t0 = now + 0.55 + idx * 0.19;
                    o.type = 'sawtooth';
                    o.frequency.setValueAtTime(freq, t0);
                    g.gain.setValueAtTime(0.032, t0);
                    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
                    o.connect(g);
                    g.connect(ctx.destination);
                    o.start(t0);
                    o.stop(t0 + 0.17);
                });

                // Stage 3: Signal Lock-In Chime & Sub-Drop at 1.82s
                [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    const t0 = now + 1.82 + idx * 0.035;
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(freq, t0);
                    g.gain.setValueAtTime(0.055, t0);
                    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.45);
                    o.connect(g);
                    g.connect(ctx.destination);
                    o.start(t0);
                    o.stop(t0 + 0.48);
                });
            } else if (mode === 'thunder_shift') {
                // Deep cinematic sub-drop when The Shift hits
                const dropOsc = ctx.createOscillator();
                const dropGain = ctx.createGain();
                dropOsc.type = 'sine';
                dropOsc.frequency.setValueAtTime(98, now);
                dropOsc.frequency.exponentialRampToValueAtTime(29, now + 1.25);
                dropGain.gain.setValueAtTime(0.18, now);
                dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
                dropOsc.connect(dropGain);
                dropGain.connect(ctx.destination);
                dropOsc.start(now);
                dropOsc.stop(now + 1.5);
            } else if (mode === 'sanctuary_chime') {
                [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    const t0 = now + idx * 0.075;
                    o.type = 'triangle';
                    o.frequency.setValueAtTime(freq, t0);
                    g.gain.setValueAtTime(0.055, t0);
                    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
                    o.connect(g);
                    g.connect(ctx.destination);
                    o.start(t0);
                    o.stop(t0 + 0.35);
                });
            } else if (mode === 'turntable_rotate') {
                // Soft futuristic holographic turntable rotation servo chime
                const servoOsc = ctx.createOscillator();
                const servoGain = ctx.createGain();
                servoOsc.type = 'sine';
                servoOsc.frequency.setValueAtTime(165, now);
                servoOsc.frequency.exponentialRampToValueAtTime(330, now + 0.45);
                servoGain.gain.setValueAtTime(0.0001, now);
                servoGain.gain.linearRampToValueAtTime(0.038, now + 0.12);
                servoGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
                servoOsc.connect(servoGain);
                servoGain.connect(ctx.destination);
                servoOsc.start(now);
                servoOsc.stop(now + 0.58);
            } else if (mode === 'glitch_out') {
                // Crisp reverse static slice-glitch sound when Syn glitches away
                [880, 659.25, 440, 293.66, 146.83].forEach((freq, idx) => {
                    const o = ctx.createOscillator();
                    const g = ctx.createGain();
                    const t0 = now + idx * 0.09;
                    o.type = 'sawtooth';
                    o.frequency.setValueAtTime(freq, t0);
                    g.gain.setValueAtTime(0.035, t0);
                    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.11);
                    o.connect(g);
                    g.connect(ctx.destination);
                    o.start(t0);
                    o.stop(t0 + 0.12);
                });
            }
        } catch (_) {}
    }

    /**
     * Live 60fps Moving Television Static Snow Engine for Scene 5 (The TV Pile Scene)
     * Renders boiling CRT snow, rolling horizontal sync bars, and scanline tear streaks
     * directly into #tv-pile-static-canvas (masked to all 58 static TV screens in the pile!)
     */
    function renderTvPileStaticCanvas(now, era) {
        const sw = 344; // 1/4 of 1376 -> crisp 4x4 pixel CRT snow grains
        const sh = 192; // 1/4 of 768
        if (era === 5 && tvPileStaticCanvas && (tvPileStaticCanvas.width !== sw || tvPileStaticCanvas.height !== sh)) {
            tvPileStaticCanvas.width = sw;
            tvPileStaticCanvas.height = sh;
            tvStaticCtx = tvPileStaticCanvas.getContext('2d');
            if (tvStaticCtx && !tvStaticImgData) {
                tvStaticImgData = tvStaticCtx.createImageData(sw, sh);
            }
        }
        if (era === 4 && shutteredArcadeStaticCanvas && (shutteredArcadeStaticCanvas.width !== sw || shutteredArcadeStaticCanvas.height !== sh)) {
            shutteredArcadeStaticCanvas.width = sw;
            shutteredArcadeStaticCanvas.height = sh;
            shutteredStaticCtx = shutteredArcadeStaticCanvas.getContext('2d');
            if (shutteredStaticCtx && !tvStaticImgData) {
                tvStaticImgData = shutteredStaticCtx.createImageData(sw, sh);
            }
        }
        const activeCtx = (era === 4) ? shutteredStaticCtx : (era === 5) ? tvStaticCtx : null;
        if (!activeCtx || !tvStaticImgData) return;

        const data = tvStaticImgData.data;
        const t = (now || performance.now()) * 0.001;
        const bar1Y = Math.floor(((t * 68) % sh + sh) % sh);
        const bar2Y = Math.floor((((t * 115) + sh * 0.48) % sh + sh) % sh);
        const tearRow = Math.random() < 0.65 ? Math.floor(Math.random() * sh) : -10;

        let p = 0;
        let rng = ((now | 0) * 2654435761) >>> 0;
        for (let y = 0; y < sh; y++) {
            const scanShade = (y & 1) === 1 ? 0.78 : 1.0;
            const d1 = Math.abs(y - bar1Y);
            const d2 = Math.abs(y - bar2Y);
            const syncBoost = (d1 < 7 ? (7 - d1) * 14 : 0) + (d2 < 4 ? (4 - d2) * 18 : 0);
            const isTear = Math.abs(y - tearRow) <= 1;

            for (let x = 0; x < sw; x++) {
                // Fast integer xorshift PRNG for zero-overhead television snow static
                rng ^= rng << 13;
                rng ^= rng >>> 17;
                rng ^= rng << 5;
                const rb = rng & 255;
                let luma;
                if (isTear) {
                    luma = rb > 64 ? 250 : 45;
                } else if (rb > 184) {
                    luma = 215 + ((rb * 40) >> 8);
                } else if (rb < 61) {
                    luma = 32 + ((rb * 48) >> 8);
                } else {
                    luma = 95 + ((rb * 115) >> 8);
                }
                luma = Math.min(255, (luma + syncBoost) * scanShade);

                // Authentic cool-white CRT television phosphor tint
                data[p] = (luma * 230) >> 8;
                data[p + 1] = (luma * 246) >> 8;
                data[p + 2] = Math.min(255, (luma * 271) >> 8);
                data[p + 3] = 255;
                p += 4;
            }
        }
        activeCtx.putImageData(tvStaticImgData, 0, 0);
    }

    /**
     * Live Moving Retro Gameplay & CRT Monitor Engine for Scenes 1, 2, 3, 4, 7, 8
     * + Magical Bioluminescent Blue Tree Sap & Mana Shimmer Engine for Scene 8!
     */
    const eraCrtCanvases = {};
    let treeMagicCanvasEl = null;

    function renderEraCrtGameplayAndTreeMagic(now, era) {
        const sceneNum = (era === 0) ? 1 : (era === 1) ? 2 : (era === 2) ? 3 : (era === 3) ? 4 : (era === 6) ? 7 : (era === 7) ? 8 : 0;
        if (!sceneNum) return;

        if (!eraCrtCanvases[sceneNum]) {
            eraCrtCanvases[sceneNum] = document.querySelector(`[data-era-crt-canvas="${sceneNum}"]`);
        }
        const crtCanvas = eraCrtCanvases[sceneNum];
        const t = (now || performance.now()) * 0.001;

        if (crtCanvas) {
            const cw = 344;
            const ch = 192;
            if (crtCanvas.width !== cw || crtCanvas.height !== ch) {
                crtCanvas.width = cw;
                crtCanvas.height = ch;
            }
            const gctx = crtCanvas.getContext('2d');
            if (gctx) {
                gctx.clearRect(0, 0, cw, ch);

                // Base CRT phosphor glow + scrolling retro starfield / synth-grid background across all masked screen zones
                const pulse = 0.24 + 0.12 * Math.sin(t * 4.5);
                gctx.fillStyle = (sceneNum === 1 || sceneNum === 4)
                    ? `rgba(0, 225, 255, ${pulse})`
                    : (sceneNum === 2)
                        ? `rgba(60, 245, 190, ${pulse})`
                        : `rgba(0, 200, 255, ${pulse})`;
                gctx.fillRect(0, 0, cw, ch);

                // Moving retro arcade sprites (spaceships, laser bolts, bouncing platformer blocks, scrolling road lines)
                for (let i = 0; i < 28; i++) {
                    const seed = i * 37.3;
                    const sx = ((seed * 19 + t * (34 + (i % 5) * 14) * (i % 2 === 0 ? 1 : -1)) % cw + cw) % cw;
                    const sy = ((seed * 11 + Math.sin(t * 3.8 + i) * 18) % ch + ch) % ch;
                    const isLaser = (i % 3 === 0);
                    if (isLaser) {
                        gctx.fillStyle = (i % 2 === 0) ? 'rgba(255, 255, 120, 0.95)' : 'rgba(255, 65, 175, 0.95)';
                        gctx.fillRect(Math.floor(sx), Math.floor(sy), 8, 2);
                    } else {
                        gctx.fillStyle = (i % 4 === 0)
                            ? 'rgba(0, 255, 235, 0.95)'
                            : (i % 4 === 1)
                                ? 'rgba(255, 215, 65, 0.95)'
                                : 'rgba(135, 255, 120, 0.92)';
                        gctx.fillRect(Math.floor(sx), Math.floor(sy), 4, 4);
                        gctx.fillStyle = '#ffffff';
                        gctx.fillRect(Math.floor(sx) + 1, Math.floor(sy) + 1, 2, 2);
                    }
                }

                // Rolling horizontal CRT refresh scanbars inside the TVs
                const scanY1 = ((t * 48) % ch + ch) % ch;
                const scanY2 = (((t * 76) + ch * 0.5) % ch + ch) % ch;
                gctx.fillStyle = 'rgba(200, 250, 255, 0.38)';
                gctx.fillRect(0, Math.floor(scanY1), cw, 3);
                gctx.fillStyle = 'rgba(255, 120, 220, 0.28)';
                gctx.fillRect(0, Math.floor(scanY2), cw, 2);
            }
        }

        // Scene 8 (era === 7): Magical Bioluminescent Blue Tree Sap Waves & Shimmering Cyan Mana Particles!
        if (era === 7) {
            if (!treeMagicCanvasEl) {
                treeMagicCanvasEl = document.querySelector('[data-era-tree-canvas="8"]');
            }
            if (treeMagicCanvasEl) {
                const tw = 344;
                const th = 192;
                if (treeMagicCanvasEl.width !== tw || treeMagicCanvasEl.height !== th) {
                    treeMagicCanvasEl.width = tw;
                    treeMagicCanvasEl.height = th;
                }
                const tctx = treeMagicCanvasEl.getContext('2d');
                if (tctx) {
                    tctx.clearRect(0, 0, tw, th);

                    // Rising bioluminescent blue/cyan sap energy wave traveling up the tree trunk veins into the canopy
                    const waveY = th - (((t * 36) % (th + 60)));
                    const waveGrad = tctx.createLinearGradient(0, waveY - 38, 0, waveY + 38);
                    waveGrad.addColorStop(0, 'rgba(0, 210, 255, 0)');
                    waveGrad.addColorStop(0.5, 'rgba(110, 252, 255, 0.85)');
                    waveGrad.addColorStop(1, 'rgba(0, 160, 255, 0)');
                    tctx.fillStyle = waveGrad;
                    tctx.fillRect(0, 0, tw, th);

                    // Second harmonic shimmer pulse across the cyan leaves & stream
                    const waveY2 = ((t * 24) % (th + 50)) - 25;
                    const waveGrad2 = tctx.createLinearGradient(0, waveY2 - 28, 0, waveY2 + 28);
                    waveGrad2.addColorStop(0, 'rgba(0, 245, 212, 0)');
                    waveGrad2.addColorStop(0.5, 'rgba(0, 235, 255, 0.65)');
                    waveGrad2.addColorStop(1, 'rgba(0, 245, 212, 0)');
                    tctx.fillStyle = waveGrad2;
                    tctx.fillRect(0, 0, tw, th);

                    // Sparkling electric-blue mana nodes pulsing inside the blue tree accents
                    for (let i = 0; i < 36; i++) {
                        const px = ((i * 53.7 + Math.sin(t * 1.8 + i) * 14) % tw + tw) % tw;
                        const py = ((i * 29.1 - t * (12 + (i % 4) * 5)) % th + th) % th;
                        const sparkAlpha = 0.45 + 0.55 * Math.sin(t * 4.2 + i * 1.7);
                        tctx.fillStyle = `rgba(175, 252, 255, ${sparkAlpha})`;
                        tctx.beginPath();
                        tctx.arc(px, py, 2.2 + (i % 3) * 0.9, 0, Math.PI * 2);
                        tctx.fill();
                    }
                }
            }
        }
    }

    let lastHoloCanvasFrameTime = 0;
    let lastClearedHoloEra = null;

    function renderHoloEraCanvas(now) {
        if (!holoCanvasActive || !holoEraCanvas) return;

        // Throttle canvas rendering to a smooth ~30fps (32ms interval) to free main-thread & GPU bandwidth
        const frameNow = now || performance.now();
        if (frameNow - lastHoloCanvasFrameTime < 32) {
            holoCanvasRaf = requestAnimationFrame(renderHoloEraCanvas);
            return;
        }
        lastHoloCanvasFrameTime = frameNow;

        const ctx = holoEraCanvas.getContext('2d');
        if (!ctx) return;

        const w = window.innerWidth;
        const h = window.innerHeight;
        if (holoEraCanvas.width !== w || holoEraCanvas.height !== h) {
            holoEraCanvas.width = w;
            holoEraCanvas.height = h;
            lastClearedHoloEra = null;
        }

        const era = targetHoloEra;
        // Skip redundant full-screen clearRect on scenes with zero canvas particles (era === -2 or era === 8)
        if (era === -2 || era === 8) {
            if (lastClearedHoloEra !== era) {
                ctx.clearRect(0, 0, w, h);
                lastClearedHoloEra = era;
            }
            holoCanvasRaf = requestAnimationFrame(renderHoloEraCanvas);
            return;
        }
        lastClearedHoloEra = era;

        const t = frameNow * 0.001;
        // Keep canvas 100% transparent so the full-screen 16-bit scene artwork shines unobstructed!
        ctx.clearRect(0, 0, w, h);

        if (era >= 0 && era <= 7 && era !== 4 && era !== 5) {
            renderEraCrtGameplayAndTreeMagic(frameNow, era);
        }

        if (era === -2) {
            // 0.00s .. 12.00s: Pure Pitch-Black Screen for 2.40s, then 3 Separate Lines Typing & Disappearing One by One:
            // 1) "Hello My Old Friend..." -> disappears
            // 2) "Its Been Awhile...." (+ Music Fades In!) -> disappears
            // 3) "I Am Synth..." -> disappears
        } else if (era === -1) {
            // 12.00s .. 14.40s: Synth Glitches onto the Screen with Rapidly Flickering Floor Light + Live Scanline Glitch Sparks!
            const elapsedGlitch = Math.max(0, ((now || performance.now()) - holoJourneyStartPerfNow) * 0.001 - 12.00);
            const leftZoneW = Math.min(w * 0.40, 440);
            const owlCenterX = Math.min(w * 0.16, 220);
            const owlBottomY = h - 32;
            const owlTopY = Math.max(h * 0.44, h - 450);

            // Rapidly flickering floor projector pool directly underneath Syn
            const flickerOn = (Math.sin(t * 58.0) * Math.cos(t * 23.0)) > -0.15 || elapsedGlitch > 1.80;
            if (flickerOn) {
                const flGrad = ctx.createRadialGradient(owlCenterX, owlBottomY - 6, 4, owlCenterX, owlBottomY - 6, 175);
                const flAlpha = elapsedGlitch > 1.80 ? 0.42 : (0.18 + Math.random() * 0.46);
                flGrad.addColorStop(0, `rgba(255, 255, 255, ${flAlpha})`);
                flGrad.addColorStop(0.35, `rgba(0, 240, 255, ${flAlpha * 0.85})`);
                flGrad.addColorStop(0.70, `rgba(255, 45, 149, ${flAlpha * 0.45})`);
                flGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
                ctx.fillStyle = flGrad;
                ctx.beginPath();
                ctx.ellipse(owlCenterX, owlBottomY - 6, 175, 28, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            // Horizontal hologram interference bars snapping across Syn's projection zone
            const numSlices = elapsedGlitch < 1.85 ? 16 : 5;
            for (let i = 0; i < numSlices; i++) {
                if (Math.random() > 0.52) continue;
                const sy = owlTopY + Math.random() * (owlBottomY - owlTopY);
                const sh = 1.5 + Math.random() * 5;
                const sx = Math.max(12, owlCenterX - 160 + (Math.random() - 0.5) * 80);
                const sw = 60 + Math.random() * 220;
                ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.42)' : 'rgba(255, 45, 149, 0.36)';
                ctx.fillRect(sx, sy, sw, sh);
            }

            // Rising vector hologram sparks from the floor emitter ring
            holoParticles.forEach((pt, idx) => {
                if (idx > 28) return;
                const py = ((pt.y - t * (pt.speed * 1.85)) % 1 + 1) % 1;
                const px = 22 + (pt.x * leftZoneW * 0.82) + Math.sin(t * 6.0 + pt.phase) * 14;
                const y = owlTopY + py * (owlBottomY - owlTopY);
                ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 240, 255, 0.78)' : 'rgba(255, 45, 149, 0.72)';
                ctx.fillRect(px, y, pt.size * 1.4, pt.size * 1.4);
            });
        } else if (era <= 1) {
            // Warm nostalgic projector dust motes & golden/cyan sparkles drifting over 80s/90s scenes
            holoParticles.forEach((pt, idx) => {
                const py = ((pt.y - t * (pt.speed * 0.38)) % 1 + 1) % 1;
                const px = pt.x * w + Math.sin(t * 1.1 + pt.phase) * 18;
                const y = py * h * 0.86;
                const pulse = 0.35 + 0.35 * Math.sin(t * 2.2 + pt.phase);
                ctx.fillStyle = idx % 2 === 0 ? `rgba(255, 215, 110, ${pulse})` : `rgba(0, 240, 255, ${pulse * 0.85})`;
                ctx.beginPath();
                ctx.arc(px, y, pt.size, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (era === 2 || era === 3) {
            // Warm Y2K cyber-emerald & golden friendship bokeh motes over 2000s scenes
            holoParticles.forEach((pt, idx) => {
                const py = ((pt.y - t * (pt.speed * 0.38)) % 1 + 1) % 1;
                const px = pt.x * w + Math.cos(t * 1.1 + pt.phase) * 16;
                const pulse = 0.35 + 0.35 * Math.cos(t * 2.0 + pt.phase);
                ctx.fillStyle = idx % 2 === 0 ? `rgba(0, 245, 212, ${pulse})` : `rgba(255, 223, 120, ${pulse})`;
                ctx.beginPath();
                ctx.arc(px, py * h * 0.86, pt.size, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (era === 4 || era === 5) {
            // Periodic atmospheric sheet-lightning flashes in the storm sky
            const lightningCycle = (t * 0.42) % 1;
            if ((lightningCycle > 0.18 && lightningCycle < 0.205) || (lightningCycle > 0.22 && lightningCycle < 0.235)) {
                ctx.fillStyle = 'rgba(175, 220, 255, 0.14)';
                ctx.fillRect(0, 0, w, h);
            }

            // Full-Screen Diagonal Pouring Rain Streaks & Splash Ripples across 100% of the viewport width & height
            ctx.lineWidth = 1.45;
            holoRainDrops.forEach((drop, idx) => {
                const prog = (drop.y + t * drop.speed) % 1;
                const rx = ((((drop.x - prog * 0.15) % 1) + 1) % 1) * w;
                const ry = prog * (h + 60) - 30;
                ctx.strokeStyle = `rgba(185, 225, 255, ${drop.alpha * 1.12})`;
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                ctx.lineTo(rx - drop.len * 0.22, ry + drop.len);
                ctx.stroke();

                // Subtle rain splash ripples across the entire width of the screen
                if (idx % 4 === 0 && prog > 0.86) {
                    const splashProg = (prog - 0.86) / 0.14;
                    const splashR = 2 + splashProg * 14;
                    const splashAlpha = (1 - splashProg) * 0.28;
                    ctx.strokeStyle = `rgba(190, 228, 255, ${splashAlpha})`;
                    ctx.beginPath();
                    ctx.ellipse(rx, (0.86 + (idx % 12) * 0.011) * h, splashR, splashR * 0.28, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }
            });

            if (era === 4 || era === 5) {
                // Render live moving television static inside all static TV screens in Scene 4 (Shutdown Arcade) & Scene 5 (TV Pile)!
                renderTvPileStaticCanvas(frameNow, era);
            }
            if (era === 5) {
                // Full-screen CRT snow flicker & rolling vertical sync bar on the Corporate Static scene
                for (let i = 0; i < 56; i++) {
                    const sx = Math.random() * w;
                    const sy = Math.random() * h;
                    const sw = 8 + Math.random() * 32;
                    const luma = Math.floor(160 + Math.random() * 95);
                    ctx.fillStyle = `rgba(${luma}, ${luma}, ${luma}, 0.14)`;
                    ctx.fillRect(sx, sy, sw, 2);
                }
                const barY = ((t * 130) % (h + 100)) - 50;
                const barGrad = ctx.createLinearGradient(0, barY, 0, barY + 36);
                barGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
                barGrad.addColorStop(0.5, 'rgba(190, 225, 255, 0.12)');
                barGrad.addColorStop(1, 'rgba(255, 0, 85, 0.06)');
                ctx.fillStyle = barGrad;
                ctx.fillRect(0, barY, w, 36);
            }
        } else if (era === 6 || era === 7) {
            // Soaring golden canopy fireflies, sakura blossom petals & magical starlight rain over Rebirth & Sanctuary Finale across the full screen
            holoParticles.forEach((pt, idx) => {
                const isFallingStarlight = era === 7 && idx % 3 === 0;
                const py = isFallingStarlight
                    ? ((pt.y + t * (pt.speed * 0.32)) % 1 + 1) % 1
                    : ((pt.y - t * (pt.speed * 0.44)) % 1 + 1) % 1;
                const px = pt.x * w + Math.sin(t * 1.4 + pt.phase) * 22;
                const y = py * h;
                const glow = 0.48 + 0.48 * Math.sin(t * 2.8 + pt.phase);
                if (idx % 3 === 0) {
                    ctx.fillStyle = `rgba(0, 245, 255, ${glow * 0.9})`;
                } else if (idx % 3 === 1) {
                    ctx.fillStyle = `rgba(255, 165, 230, ${glow * 0.88})`;
                } else {
                    ctx.fillStyle = `rgba(255, 222, 105, ${glow})`;
                }
                ctx.beginPath();
                ctx.arc(px, y, pt.size * (era === 7 ? 1.45 : 1.25), 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (era >= 9 && activeFlashCrewId && crewActors[activeFlashCrewId]) {
            // Scenes 9..12: Flickering Floor Light & Hologram Scan Sparks at the Spot of the Crew Member Glitching In!
            const elapsedCrewGlitch = Math.max(0, ((now || performance.now()) - activeCrewGlitchStartPerfNow) * 0.001);
            if (elapsedCrewGlitch < 2.25) {
                const cActor = crewActors[activeFlashCrewId];
                const crewCenterX = (cActor.targetX || cActor.posX || w * 0.5) + (cActor.width || 170) * 0.5;
                const crewBottomY = h - 28;
                const crewTopY = Math.max(h * 0.48, h - 380);

                // Rapidly flickering floor projector pool directly underneath the crew member glitching in
                const flickerOn = (Math.sin(t * 62.0) * Math.cos(t * 27.0)) > -0.18 || elapsedCrewGlitch > 1.60;
                if (flickerOn) {
                    const flGrad = ctx.createRadialGradient(crewCenterX, crewBottomY - 4, 4, crewCenterX, crewBottomY - 4, 145);
                    const flAlpha = elapsedCrewGlitch > 1.60 ? 0.36 : (0.20 + Math.random() * 0.48);
                    flGrad.addColorStop(0, `rgba(255, 255, 255, ${flAlpha})`);
                    flGrad.addColorStop(0.35, `rgba(0, 240, 255, ${flAlpha * 0.85})`);
                    flGrad.addColorStop(0.70, `rgba(255, 45, 149, ${flAlpha * 0.48})`);
                    flGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
                    ctx.fillStyle = flGrad;
                    ctx.beginPath();
                    ctx.ellipse(crewCenterX, crewBottomY - 4, 145, 24, 0, 0, Math.PI * 2);
                    ctx.fill();
                }

                // Horizontal hologram interference bars snapping across the crew member's spot
                const numSlices = elapsedCrewGlitch < 1.60 ? 12 : 4;
                for (let i = 0; i < numSlices; i++) {
                    if (Math.random() > 0.52) continue;
                    const sy = crewTopY + Math.random() * (crewBottomY - crewTopY);
                    const sh = 1.5 + Math.random() * 4;
                    const sx = crewCenterX - 110 + (Math.random() - 0.5) * 60;
                    const sw = 50 + Math.random() * 160;
                    ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.44)' : 'rgba(255, 45, 149, 0.38)';
                    ctx.fillRect(sx, sy, sw, sh);
                }

                // Rising vector hologram sparks from the floor light
                holoParticles.forEach((pt, idx) => {
                    if (idx > 22) return;
                    const py = ((pt.y - t * (pt.speed * 1.9)) % 1 + 1) % 1;
                    const px = crewCenterX - 85 + pt.x * 170 + Math.sin(t * 6.0 + pt.phase) * 10;
                    const y = crewTopY + py * (crewBottomY - crewTopY);
                    ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 240, 255, 0.80)' : 'rgba(255, 45, 149, 0.74)';
                    ctx.fillRect(px, y, pt.size * 1.35, pt.size * 1.35);
                });
            }
        }

        holoCanvasRaf = requestAnimationFrame(renderHoloEraCanvas);
    }

    function anchorStationaryOwlSpot() {
        if (!owlActorEl) return;
        if (owlWalkRaf) {
            cancelAnimationFrame(owlWalkRaf);
            owlWalkRaf = null;
        }
        isOwlWalking = false;
        owlActorEl.style.transform = '';
    }

    let synthHelloTimers = [];
    function clearSynthHelloTimers() {
        synthHelloTimers.forEach((id) => clearTimeout(id));
        synthHelloTimers = [];
        if (synthOpeningGreetingEl) {
            synthOpeningGreetingEl.classList.remove('active', 'glitch-fade-out', 'line-fade-out');
        }
        if (synthGreetingTextEl) {
            synthGreetingTextEl.textContent = '';
        }
    }

    function startHoloButlerJourney() {
        if (sequenceComplete) return;
        inPrologue = true;
        currentPrologueIndex = -1;
        state = 'VILLAIN_BANTER';
        holoJourneyStartPerfNow = performance.now();
        clearSynthHelloTimers();

        if (stage) {
            stage.classList.remove('syn-exited');
        }
        if (document.body) {
            document.body.classList.remove('diorama-reveal-active', 'syn-in-background', 'coming-soon-finale-active');
            document.body.classList.add('holo-journey-active', 'holo-pitch-black');
        }
        if (holoEraSlides) {
            holoEraSlides.forEach((slide) => slide.classList.remove('active'));
        }
        if (holoStage) {
            holoStage.setAttribute('data-mood', 'nostalgia');
            holoStage.classList.remove('dematerialize', 'outro-welcome-crew', 'holo-stage-thunder-shake', 'sanctuary-living-backdrop');
            holoStage.classList.add('active', 'pitch-black-opening');
        }
        if (synthSteampunkComingSoonEl) {
            synthSteampunkComingSoonEl.classList.remove('visible');
        }

        anchorStationaryOwlSpot();
        setOwlButlerPose('idle');
        if (owlActorEl) {
            // Keep Synth completely hidden during the black pause & while the 3 greeting lines type and disappear
            owlActorEl.classList.remove('holo-beam-out', 'holo-beam-in', 'holo-glitch-in', 'center-stage-coming-soon', 'walking-to-center');
            owlActorEl.classList.add('pre-glitch-hidden');
        }

        holoCanvasActive = true;
        targetHoloEra = -2;
        if (holoCanvasRaf) cancelAnimationFrame(holoCanvasRaf);
        holoCanvasRaf = requestAnimationFrame(renderHoloEraCanvas);

        // Start the master WAV (assets/syn_journey.wav?v=80):
        // - 0.00s .. 2.40s: Pure pitch-black dramatic silence
        // - 2.40s .. 5.48s: Line 1 ("Hello My Old Friend...") types out, holds, and disappears completely
        // - 5.80s .. 8.85s: Line 2 ("Its Been Awhile....") types out as Kingdom Hearts music softly fades in, holds, and disappears completely
        // - 9.20s .. 11.95s: Line 3 ("I Am Synth...") types out, holds, and disappears completely
        // - 12.00s .. 14.40s: Synth glitches onto the screen with flickering floor light
        // - 14.40s onwards: Scenes 0..12
        startHoloEmotionalScore();

        const line1 = 'Hello My Old Friend...';
        const line2 = 'Its Been Awhile....';
        const line3 = 'I Am Synth...';

        // LINE 1 (2.40s): Type "Hello My Old Friend..." -> hold -> disappear before Line 2!
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.remove('glitch-fade-out', 'line-fade-out');
                synthOpeningGreetingEl.classList.add('active');
            }
            for (let i = 1; i <= line1.length; i++) {
                const idx = i;
                synthHelloTimers.push(setTimeout(() => {
                    if (!inPrologue || sequenceComplete) return;
                    if (synthGreetingTextEl) synthGreetingTextEl.textContent = line1.slice(0, idx);
                }, (idx - 1) * 76));
            }
        }, 2400));

        // Fade out & clear Line 1 (5.05s .. 5.48s) so it completely disappears before Line 2 starts
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.add('line-fade-out');
            }
        }, 5050));
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
        }, 5480));

        // LINE 2 (5.80s): Type "Its Been Awhile...." AND bring in the music softly -> hold -> disappear before Line 3!
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            startDearlyBelovedCutsceneBed();
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.remove('glitch-fade-out', 'line-fade-out');
                synthOpeningGreetingEl.classList.add('active');
            }
            for (let i = 1; i <= line2.length; i++) {
                const idx = i;
                synthHelloTimers.push(setTimeout(() => {
                    if (!inPrologue || sequenceComplete) return;
                    if (synthGreetingTextEl) synthGreetingTextEl.textContent = line2.slice(0, idx);
                }, (idx - 1) * 78));
            }
        }, 5800));

        // Fade out & clear Line 2 (8.40s .. 8.85s) so it completely disappears before Line 3 starts
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.add('line-fade-out');
            }
        }, 8400));
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
        }, 8850));

        // LINE 3 (9.20s): Type "I Am Synth..." -> hold -> disappear before Synth glitches in!
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.remove('glitch-fade-out', 'line-fade-out');
                synthOpeningGreetingEl.classList.add('active');
            }
            for (let i = 1; i <= line3.length; i++) {
                const idx = i;
                synthHelloTimers.push(setTimeout(() => {
                    if (!inPrologue || sequenceComplete) return;
                    if (synthGreetingTextEl) synthGreetingTextEl.textContent = line3.slice(0, idx);
                }, (idx - 1) * 84));
            }
        }, 9200));

        // Fade out & clear Line 3 (11.55s .. 11.95s) right before Synth glitches in at 12.00s
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthOpeningGreetingEl) {
                synthOpeningGreetingEl.classList.add('glitch-fade-out');
            }
        }, 11550));
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            if (synthGreetingTextEl) synthGreetingTextEl.textContent = '';
        }, 11950));

        // At 12.00s: Glitch Synth onto the left side of the screen with his flickering floor light!
        synthHelloTimers.push(setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            targetHoloEra = -1;
            if (owlActorEl) {
                owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-out', 'holo-beam-in', 'holo-glitch-in');
                void owlActorEl.offsetWidth;
                owlActorEl.classList.add('holo-glitch-in');
            }
            playHoloButlerSfx('beam_in');
        }, 12000));

        if (holoGlitchTimer) clearTimeout(holoGlitchTimer);
        holoGlitchTimer = setTimeout(() => {
            if (!inPrologue || sequenceComplete) return;
            clearSynthHelloTimers();
            if (document.body) {
                document.body.classList.remove('holo-pitch-black');
            }
            if (holoStage) {
                holoStage.classList.remove('pitch-black-opening');
            }
            if (owlActorEl) {
                owlActorEl.classList.remove('pre-glitch-hidden', 'holo-glitch-in');
            }
            holoCanvasActive = true;
            targetHoloEra = 0;
            playPrologueStep(0, false);
        }, 14400);
    }

    /**
     * Pure-Black Stage One-by-One Hologram Glitch-In & Flickering Floor Light Intro + Proportional Final Lineup
     * - During Scene 8: Era slides fade out to a 100% pure pitch-black (#000000) main page while Synth invites the crew out.
     * - During Scenes 9, 10, 11, 12: As Synth calls Chloe -> CAB-84 -> Akari -> Grizz one by one on the black screen,
     *   a flickering floor light ignites at their spot and they glitch/beam in one by one (just like Synth!) with their link button above them.
     * - After Synth glitches away: All 4 crew members step smoothly into their 100% proportional full-screen positions.
     */
    let activeFlashCrewId = null;
    let activeCrewGlitchStartPerfNow = 0;
    let crewGlitchClearTimer = null;

    function hideActionBackdropFlash() {
        activeFlashCrewId = null;
        if (crewGlitchClearTimer) {
            clearTimeout(crewGlitchClearTimer);
            crewGlitchClearTimer = null;
        }
        friendsOnlyOrder.forEach((id) => {
            const actor = crewActors[id];
            if (actor && actor.el) {
                actor.el.classList.remove('crew-glitch-in');
            }
        });
    }

    function updateSpotlightFramePosition() {
        // No background flash card — main screen stays 100% pure black (#000000)
    }

    function ensureStationDropLoopRunning() {
        if (crewWalkAlongsideRaf) return;
        let lastTime = performance.now();
        let walkStepTimer = 0;

        function tickStationDrop(now) {
            const dt = Math.min((now - lastTime) / 1000, 0.08);
            lastTime = now;
            walkStepTimer += dt * 1000;
            const adv = walkStepTimer >= STEP_DURATION;
            if (adv) walkStepTimer = 0;

            let anyMoving = false;
            friendsOnlyOrder.forEach((id) => {
                const actor = crewActors[id];
                if (!actor || !actor.movingToStation) return;
                anyMoving = true;

                const targetX = actor.targetX;
                const targetY = typeof actor.targetY === 'number' ? actor.targetY : 0;
                const targetScale = typeof actor.targetScale === 'number' ? actor.targetScale : 1.0;
                const dx = targetX - actor.posX;
                const dy = targetY - (actor.posY || 0);
                const ds = targetScale - (actor.currentScale || 1.0);

                actor.posX += dx * Math.min(1, dt * 5.4);
                actor.posY = (actor.posY || 0) + dy * Math.min(1, dt * 5.4);
                actor.currentScale = (actor.currentScale || 1.0) + ds * Math.min(1, dt * 5.4);

                if (adv && Math.abs(dx) > 12) {
                    actor.walkFrame++;
                    setActorPose(id, friendWalkCycle[actor.walkFrame % friendWalkCycle.length]);
                }

                if (Math.abs(dx) < 2.0 && Math.abs(dy) < 1.5 && Math.abs(ds) < 0.01) {
                    actor.posX = targetX;
                    actor.posY = targetY;
                    actor.currentScale = targetScale;
                    actor.movingToStation = false;
                    actor.arrived = true;
                    actor.el.style.zIndex = String(actor.targetZIndex || '');
                    actor.el.style.filter = '';
                    setActorFacing(id, false);
                    setActorPose(id, actor.isHovered ? 'talk2' : 'idle');
                }
                actor.el.style.transform = `translate3d(${actor.posX.toFixed(1)}px, ${(actor.posY || 0).toFixed(1)}px, 0) scale(${(actor.currentScale || 1).toFixed(3)})`;
            });

            if (anyMoving) {
                crewWalkAlongsideRaf = requestAnimationFrame(tickStationDrop);
            } else {
                crewWalkAlongsideRaf = null;
            }
        }

        crewWalkAlongsideRaf = requestAnimationFrame(tickStationDrop);
    }

    function rotateTurntableToCrewMember(crewId) {
        computeTargetPositions(true, true);
        if (crewGlitchClearTimer) {
            clearTimeout(crewGlitchClearTimer);
            crewGlitchClearTimer = null;
        }

        // Lock in any previously glitched-in crew members at their proportional spot on the black stage
        const curIntroIdx = synthIntroOrder.indexOf(crewId);
        friendsOnlyOrder.forEach((id) => {
            const prevActor = crewActors[id];
            if (!prevActor || !prevActor.el) return;
            prevActor.el.classList.remove('crew-glitch-in');
            const idIntroIdx = synthIntroOrder.indexOf(id);
            if (idIntroIdx !== -1 && idIntroIdx < curIntroIdx) {
                prevActor.movingToStation = false;
                prevActor.arrived = true;
                prevActor.posX = prevActor.targetX;
                prevActor.posY = prevActor.targetY || 0;
                prevActor.currentScale = prevActor.targetScale || 1;
                prevActor.el.style.opacity = '1';
                prevActor.el.style.pointerEvents = 'auto';
                prevActor.el.style.zIndex = String(prevActor.targetZIndex || '');
                prevActor.el.style.filter = '';
                prevActor.el.style.transform = `translate3d(${prevActor.posX.toFixed(1)}px, ${(prevActor.posY || 0).toFixed(1)}px, 0) scale(${(prevActor.currentScale || 1).toFixed(3)})`;
                setActorFacing(id, false);
                setActorPose(id, prevActor.isHovered ? 'talk2' : 'idle');
                revealLinkFor(id);
            } else if (idIntroIdx > curIntroIdx) {
                // Keep not-yet-introduced crew members hidden in the dark until Synth calls their name!
                prevActor.arrived = false;
                prevActor.el.style.opacity = '0';
                prevActor.el.style.pointerEvents = 'none';
            }
        });

        activeFlashCrewId = crewId;
        activeCrewGlitchStartPerfNow = performance.now();

        const actor = crewActors[crewId];
        if (actor && actor.el) {
            // Glitch / Beam the introduced character directly into their V-Formation spot with a flickering floor light!
            actor.posX = actor.targetX;
            actor.posY = actor.targetY || 0;
            actor.currentScale = actor.targetScale || 1;
            actor.movingToStation = false;
            actor.arrived = true;
            actor.el.style.opacity = '1';
            actor.el.style.pointerEvents = 'auto';
            actor.el.style.transformOrigin = 'bottom center';
            actor.el.style.zIndex = '1040';
            actor.el.style.filter = '';
            actor.el.style.transform = `translate3d(${actor.posX.toFixed(1)}px, ${(actor.posY || 0).toFixed(1)}px, 0) scale(${(actor.currentScale || 1).toFixed(3)})`;
            setActorFacing(crewId, false);
            setActorPose(crewId, 'talk2');
            triggerIntro360Spin(crewId);

            actor.el.classList.remove('crew-glitch-in');
            void actor.el.offsetWidth;
            actor.el.classList.add('crew-glitch-in');

            crewGlitchClearTimer = setTimeout(() => {
                if (actor && actor.el) {
                    actor.el.classList.remove('crew-glitch-in');
                    actor.el.style.zIndex = String(actor.targetZIndex || '');
                }
            }, 2000);
        }

        playHoloButlerSfx('beam_in');
    }

    function walkInCrewAlongsideSyn(snapToTargets = false) {
        if (!snapToTargets) {
            // During Scene 8 ("Everyone, come on out"), keep the black stage clear until Synth introduces each friend in Scenes 9..12!
            hideActionBackdropFlash();
            friendsOnlyOrder.forEach((id) => {
                const actor = crewActors[id];
                if (!actor || !actor.el) return;
                actor.arrived = false;
                actor.el.style.opacity = '0';
                actor.el.style.pointerEvents = 'none';
            });
        }
        if (!snapToTargets && !crewWalkedInForSyn) {
            crewWalkedInForSyn = true;
            playHoloButlerSfx('turntable_rotate');
        }
    }

    function repositionFriendsAfterSynExit() {
        if (turntableFinaleSpinTimer) {
            clearTimeout(turntableFinaleSpinTimer);
            turntableFinaleSpinTimer = null;
        }
        hideActionBackdropFlash();
        if (stage) {
            stage.classList.add('syn-exited');
        }
        if (document.body) {
            document.body.classList.remove('syn-in-background', 'diorama-reveal-active', 'coming-soon-finale-active');
        }

        computeTargetPositions(true, false);
        if (stage) {
            stage.classList.add('syn-exited');
        }
        if (document.body) {
            document.body.classList.remove('syn-in-background', 'diorama-reveal-active', 'coming-soon-finale-active');
        }
        friendsOnlyOrder.forEach((id) => {
            const actor = crewActors[id];
            if (!actor) return;
            revealLinkFor(id);
            actor.el.style.opacity = '1';
            actor.el.style.pointerEvents = 'auto';
            actor.el.style.zIndex = String(actor.targetZIndex || '');
            actor.el.style.filter = '';
            const targetY = typeof actor.targetY === 'number' ? actor.targetY : 0;
            const targetScale = typeof actor.targetScale === 'number' ? actor.targetScale : 1;
            if (typeof actor.posY !== 'number') actor.posY = targetY;
            if (typeof actor.currentScale !== 'number') actor.currentScale = targetScale;
            if (actor.posX < -80) {
                actor.posX = actor.targetX + 60;
                actor.posY = targetY;
                actor.currentScale = targetScale;
            }
            if (Math.abs(actor.targetX - actor.posX) > 3 || Math.abs(targetY - actor.posY) > 2 || Math.abs(actor.currentScale - targetScale) > 0.02) {
                actor.movingToStation = true;
                actor.arrived = false;
                setActorFacing(id, actor.targetX < actor.posX);
                setActorPose(id, 'walk1');
            } else {
                actor.movingToStation = false;
                actor.arrived = true;
                actor.posX = actor.targetX;
                actor.posY = targetY;
                actor.currentScale = targetScale;
                setActorFacing(id, false);
                setActorPose(id, actor.isHovered ? 'talk2' : 'idle');
                actor.el.style.transform = `translate3d(${actor.posX.toFixed(1)}px, ${actor.posY.toFixed(1)}px, 0) scale(${actor.currentScale.toFixed(3)})`;
            }
        });

        ensureStationDropLoopRunning();
    }

    function finishHoloButlerJourney() {
        if (!inPrologue) return;
        clearSynthHelloTimers();
        if (holoGlitchTimer) {
            clearTimeout(holoGlitchTimer);
            holoGlitchTimer = null;
        }
        if (crewWalkInOutroTimer) {
            clearTimeout(crewWalkInOutroTimer);
            crewWalkInOutroTimer = null;
        }
        if (crewWalkAlongsideRaf) {
            cancelAnimationFrame(crewWalkAlongsideRaf);
            crewWalkAlongsideRaf = null;
        }
        if (typeTimer) clearInterval(typeTimer);
        if (advanceTimer) clearTimeout(advanceTimer);
        if (owlWalkRaf) cancelAnimationFrame(owlWalkRaf);
        isTyping = false;
        isOwlWalking = false;
        stopOwlTalkAnim();
        stopCharacterTalkAnim();
        setSpeakingHighlight(null);

        if (TEASER_COMING_SOON_MODE) {
            // Keep Synth standing proudly in the center of the 3D Stage Diorama with "Coming Soon 11/14" above him!
            setOwlButlerPose('idle');
            stopHoloEmotionalScore(1.5);
            holoCanvasActive = false;
            if (holoCanvasRaf) {
                cancelAnimationFrame(holoCanvasRaf);
                holoCanvasRaf = null;
            }
            if (holoStage) {
                holoStage.classList.remove('dematerialize', 'pitch-black-opening', 'holo-stage-thunder-shake');
                holoStage.classList.add('active', 'outro-welcome-crew');
            }
            if (owlActorEl) {
                owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-in', 'holo-beam-out', 'holo-glitch-in', 'walking-to-center');
                owlActorEl.classList.add('center-stage-coming-soon');
            }
            if (synthSteampunkComingSoonEl) {
                synthSteampunkComingSoonEl.classList.add('visible');
            }
            if (document.body) {
                document.body.classList.remove('holo-journey-active', 'holo-pitch-black', 'cinema-intro-active', 'syn-in-background', 'rc-logged-in-home');
                document.body.classList.add('diorama-reveal-active', 'coming-soon-finale-active');
            }
            if (heroContainer) {
                heroContainer.classList.remove('cinematic-center', 'cinema-reveal-stage');
            }
            shiftLogoOutOfWay();
            inPrologue = false;
            state = 'GREETING';
            sequenceComplete = true;
            sessionStorage.setItem('rc_intro_seen', '1');
            sessionStorage.setItem('rc_lofi_active', '1');
            if (skipIntroBtn) skipIntroBtn.classList.add('hidden');
            startSoftLofiMusic();
            return;
        }

        setOwlButlerPose('talk2');
        stopSynVoiceLine(false);
        playHoloButlerSfx('glitch_out');
        playHoloButlerSfx('sanctuary_chime');
        stopHoloEmotionalScore(1.5);

        if (owlActorEl) {
            owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-in', 'holo-glitch-in');
            owlActorEl.classList.add('holo-beam-out');
        }
        if (holoStage) {
            holoStage.classList.remove('pitch-black-opening');
            holoStage.classList.add('dematerialize');
        }
        // Bring the RETROCANOPY logo & emblem right back to 100% brightness as Syn glitches away!
        if (document.body) {
            document.body.classList.remove('holo-journey-active', 'holo-pitch-black', 'coming-soon-finale-active', 'diorama-reveal-active', 'syn-in-background');
            document.body.classList.add('rc-logged-in-home');
        }

        // Settle all 4 crew members into their Dynamic V-Formation Hero Stance on the pure black stage!
        repositionFriendsAfterSynExit();

        setTimeout(() => {
            holoCanvasActive = false;
            if (holoCanvasRaf) {
                cancelAnimationFrame(holoCanvasRaf);
                holoCanvasRaf = null;
            }
            if (holoStage) {
                holoStage.classList.remove('active', 'dematerialize', 'pitch-black-opening', 'outro-welcome-crew', 'sanctuary-living-backdrop');
            }
            inPrologue = false;
            state = 'GREETING';
            sequenceComplete = true;
            sessionStorage.setItem('rc_intro_seen', '1');
            sessionStorage.setItem('rc_lofi_active', '1');
            shiftLogoOutOfWay();
            if (skipIntroBtn) skipIntroBtn.classList.add('hidden');
            startSoftLofiMusic();
        }, 720);
    }

    function startCharacterTalkAnim(id, isPostThrow = false) {
        stopCharacterTalkAnim();
        if (id === 'james') {
            const jamesCycle = ['talk1Drink', 'talk2Drink', 'sip', 'talk1Drink'];
            let idx = 0;
            showJamesFrame(jamesCycle[0]);
            talkAnimTimer = setInterval(() => {
                idx = (idx + 1) % jamesCycle.length;
                showJamesFrame(jamesCycle[idx]);
            }, 390);
        } else if (isPostThrow) {
            const ravenPostCycle = ['talk2', 'talk1', 'talk2', 'idle'];
            let idx = 0;
            setActorPose('raven', ravenPostCycle[0]);
            setActorPose('darkjames', 'throw');
            talkAnimTimer = setInterval(() => {
                idx = (idx + 1) % ravenPostCycle.length;
                setActorPose('raven', ravenPostCycle[idx]);
                setActorPose('darkjames', idx % 2 === 0 ? 'throw' : 'talk2');
            }, 390);
        } else {
            // Use talk1 + idle for speaking so talk2 is reserved as each crew member's signature Mouse Hover Pose!
            const friendTalkCycle = ['talk1', 'idle', 'talk1', 'idle'];
            let idx = 0;
            const actor = crewActors[id];
            setActorPose(id, actor && actor.isHovered ? 'talk2' : friendTalkCycle[0]);
            talkAnimTimer = setInterval(() => {
                idx = (idx + 1) % friendTalkCycle.length;
                if (actor && actor.isHovered) {
                    setActorPose(id, 'talk2');
                } else {
                    setActorPose(id, friendTalkCycle[idx]);
                }
            }, 390);
        }
    }

    function stopCharacterTalkAnim() {
        if (talkAnimTimer) {
            clearInterval(talkAnimTimer);
            talkAnimTimer = null;
        }
        allActorsOrder.forEach((id) => {
            const actor = crewActors[id];
            if (id === 'james') {
                if (!jamesHasExited) showJamesFrame('sip');
            } else if (actor && actor.isHovered) {
                setActorPose(id, 'talk2');
            } else {
                setActorPose(id, 'idle');
            }
        });
    }

    function revealLinkFor(id) {
        if (id === 'james' || id === 'darkjames' || id === 'raven') return;
        const actor = crewActors[id];
        if (actor && actor.linkSlot) {
            actor.linkSlot.classList.add('revealed');
        }
    }

    function finishCurrentStepTyping() {
        if (typeTimer) {
            clearInterval(typeTimer);
            typeTimer = null;
        }
        isTyping = false;
        stopCharacterTalkAnim();
        stopOwlTalkAnim();

        const stepObj = inPrologue ? prologueSteps[currentPrologueIndex] : scriptSteps[currentStepIndex];
        if (!stepObj) return;

        if (inPrologue) {
            if (holoDialogueText) {
                holoDialogueText.textContent = stepObj.text;
            }
            setOwlButlerPose(stepObj.talkPose === 'talk2' ? 'talk2' : 'idle');
        } else if (dialogueText) {
            dialogueText.textContent = stepObj.text;
        }

        if (!inPrologue) {
            // Reveal this friend's link button right as they finish introducing themselves!
            revealLinkFor(stepObj.id);
        }

        if (sequenceComplete) {
            if (dialogueHint) dialogueHint.textContent = 'CLICK ANY GUIDE TO CHAT';
            return;
        }

        if (advanceTimer) clearTimeout(advanceTimer);
        advanceTimer = setTimeout(() => {
            advanceToNextStep();
        }, stepObj.holdMs || 1800);
    }

    function advanceToNextStep(isManualSkip = false) {
        if (advanceTimer) {
            clearTimeout(advanceTimer);
            advanceTimer = null;
        }

        if (inPrologue) {
            const nextPrologueIdx = currentPrologueIndex + 1;
            if (nextPrologueIdx < prologueSteps.length) {
                playPrologueStep(nextPrologueIdx, isManualSkip);
            } else {
                finishHoloButlerJourney();
            }
            return;
        }

        const nextIdx = currentStepIndex + 1;
        if (nextIdx < scriptSteps.length) {
            playScriptStep(nextIdx);
        } else {
            // All introductions finished — mark intro seen & start soft Lofi study music in the background!
            sequenceComplete = true;
            sessionStorage.setItem('rc_intro_seen', '1');
            sessionStorage.setItem('rc_lofi_active', '1');
            setSpeakingHighlight(null);
            if (skipIntroBtn) skipIntroBtn.classList.add('hidden');
            if (dialogueHint) dialogueHint.textContent = 'CLICK ANY GUIDE TO CHAT';
            startSoftLofiMusic();
            setTimeout(() => {
                if (sequenceComplete && dialogue) {
                    dialogue.classList.remove('show');
                }
            }, 3200);
        }
    }

    function playPrologueStep(index, isManualSkip = false) {
        clearSynthHelloTimers();
        if (holoGlitchTimer) {
            clearTimeout(holoGlitchTimer);
            holoGlitchTimer = null;
        }
        if (document.body) {
            document.body.classList.remove('holo-pitch-black');
        }
        if (holoStage) {
            holoStage.classList.remove('pitch-black-opening');
        }
        if (!holoCanvasActive) {
            holoCanvasActive = true;
            if (holoCanvasRaf) cancelAnimationFrame(holoCanvasRaf);
            holoCanvasRaf = requestAnimationFrame(renderHoloEraCanvas);
        }
        if (typeTimer) clearInterval(typeTimer);
        if (advanceTimer) clearTimeout(advanceTimer);

        currentPrologueIndex = index;
        const stepObj = prologueSteps[index];
        if (!stepObj) return;

        targetHoloEra = stepObj.eraIndex;
        if (holoStage) {
            holoStage.setAttribute('data-mood', stepObj.mood || 'nostalgia');
        }
        updateHoloEraPills(stepObj.eraIndex);
        triggerHoloSceneChord(stepObj.eraIndex);

        if (owlPoseCueTimer) {
            clearTimeout(owlPoseCueTimer);
            owlPoseCueTimer = null;
        }

        // Keep Syn stationary in his fixed spot with expressive front-facing pose for each act
        anchorStationaryOwlSpot();
        setOwlButlerPose(stepObj.talkPose || 'idle');

        if (owlActorEl) {
            owlActorEl.classList.remove('pre-glitch-hidden', 'holo-glitch-in');
        }

        // Dramatic visual & audio punctuation for each Act transition
        if (stepObj.eraIndex === 0) {
            triggerHoloDramaticFlash('flash-projector-ignite');
        } else if (stepObj.eraIndex === 4) {
            // Scene 4: The Shift — Thunderclap, power-grid blackout flash & camera shake into the pouring rain!
            triggerHoloDramaticFlash('flash-thunder-blackout');
            playHoloButlerSfx('thunder_shift');
            if (holoStage) {
                holoStage.classList.remove('holo-stage-thunder-shake');
                void holoStage.offsetWidth;
                holoStage.classList.add('holo-stage-thunder-shake');
            }
            if (sabotageScreenFlash) {
                sabotageScreenFlash.classList.remove('active');
                void sabotageScreenFlash.offsetWidth;
                sabotageScreenFlash.classList.add('active');
            }
        } else if (stepObj.eraIndex === 6) {
            // Scene 6: The Spark — Warm golden sunrise shockwave banishing the rain & static!
            triggerHoloDramaticFlash('flash-golden-sunrise');
            playHoloButlerSfx('sanctuary_chime');
        } else if (stepObj.eraIndex === 7) {
            // Scene 7 ("So we built a sanctuary to keep the soul of it alive. Welcome home to Retrocanopy. You are never alone here."):
            // Start with arm down, then right as Synth says "Welcome home to Retrocanopy" (3.40s into Scene 7), extend his arm out to welcome people!
            triggerHoloDramaticFlash('flash-golden-sunrise');
            playHoloButlerSfx('sanctuary_chime');
            setOwlButlerPose('idle');
            owlPoseCueTimer = setTimeout(() => {
                if (inPrologue && currentPrologueIndex === 7) {
                    setOwlButlerPose('talk2');
                }
            }, 3400);
        } else if (stepObj.eraIndex === 8) {
            hideActionBackdropFlash();
            if (holoStage) {
                holoStage.classList.add('outro-welcome-crew');
            }
            if (document.body) {
                document.body.classList.remove('holo-journey-active', 'cinema-intro-active', 'holo-pitch-black');
                document.body.classList.add('diorama-reveal-active');
            }
            stopCharacterTalkAnim();
            setSpeakingHighlight(null);
            playHoloButlerSfx('sanctuary_chime');

            if (TEASER_COMING_SOON_MODE) {
                // TEASER COMING SOON 11/14 FINALE:
                // 1) Fade in the 3D Stage Diorama & brighten the top RETROCANOPY logo
                // 2) Walk Synth smoothly from the left side to the dead center of the stage (0.00s .. 1.15s)
                // 3) At 1.15s (when he reaches center & says "Coming soon... 11/14"), open his welcoming arm
                //    and reveal the Fancy Steampunk "Coming Soon 11/14" sign above him!
                if (document.body) {
                    document.body.classList.add('coming-soon-finale-active');
                }
                if (heroContainer) {
                    heroContainer.classList.remove('cinematic-center', 'cinema-reveal-stage');
                }
                shiftLogoOutOfWay();
                setOwlButlerPose('idle');
                if (owlActorEl) {
                    owlActorEl.classList.add('center-stage-coming-soon', 'walking-to-center');
                }
                owlPoseCueTimer = setTimeout(() => {
                    if (owlActorEl) {
                        owlActorEl.classList.remove('walking-to-center');
                    }
                    setOwlButlerPose('talk2');
                    if (synthSteampunkComingSoonEl) {
                        synthSteampunkComingSoonEl.classList.add('visible');
                    }
                    playHoloButlerSfx('sanctuary_chime');
                    setTimeout(() => {
                        setOwlButlerPose('idle');
                    }, 3200);
                }, 1150);
            } else {
                // Full Crew Intro Mode (Scene 8):
                // Keep his welcoming arm out during the first two sentences, then put his arm down right when he tells everyone to come on out (6.60s)!
                setOwlButlerPose('talk2');
                owlPoseCueTimer = setTimeout(() => {
                    if (inPrologue && currentPrologueIndex === 8) {
                        setOwlButlerPose('idle');
                    }
                }, 6600);

                if (crewWalkInOutroTimer) clearTimeout(crewWalkInOutroTimer);
                crewWalkInOutroTimer = setTimeout(() => {
                    if (inPrologue && !sequenceComplete) {
                        walkInCrewAlongsideSyn(false);
                    }
                }, 1800);
            }
        } else if (stepObj.eraIndex >= 9) {
            // Scenes 9..12: Arm stays down on his cane while he introduces Chloe, CAB-84, Akari, and Grizz!
            setOwlButlerPose('idle');
            if (crewWalkInOutroTimer) {
                clearTimeout(crewWalkInOutroTimer);
                crewWalkInOutroTimer = null;
            }
            if (turntableFinaleSpinTimer) {
                clearTimeout(turntableFinaleSpinTimer);
                turntableFinaleSpinTimer = null;
            }
            walkInCrewAlongsideSyn(true);
            if (holoStage) {
                holoStage.classList.add('outro-welcome-crew');
            }
            if (document.body) {
                document.body.classList.remove('holo-journey-active', 'cinema-intro-active', 'holo-pitch-black');
                document.body.classList.add('diorama-reveal-active');
            }
            if (stepObj.crewId) {
                rotateTurntableToCrewMember(stepObj.crewId, false);
                setSpeakingHighlight(stepObj.crewId);
                startCharacterTalkAnim(stepObj.crewId);
                revealLinkFor(stepObj.crewId);
            }
            if (stepObj.eraIndex === 12) {
                // Fade out Grizz's Action Backdrop Flash during Syn's closing farewell
                turntableFinaleSpinTimer = setTimeout(() => {
                    if (inPrologue) {
                        hideActionBackdropFlash();
                        playHoloButlerSfx('turntable_rotate');
                    }
                }, 9600);
            }
        }

        if (stepObj.eraIndex < 8) {
            hideActionBackdropFlash();
            if (holoStage) {
                holoStage.classList.remove('outro-welcome-crew');
            }
            if (document.body) {
                document.body.classList.remove('diorama-reveal-active');
                document.body.classList.add('holo-journey-active');
            }
        }

        playSynVoiceLine(index, isManualSkip);

        if (advanceTimer) clearTimeout(advanceTimer);
        advanceTimer = setTimeout(() => {
            advanceToNextStep(false);
        }, stepObj.holdMs || 8000);
    }

    if (holoStage) {
        holoStage.addEventListener('click', (e) => {
            if (!inPrologue) return;
            if (e.target && (e.target.closest('#skip-intro-btn') || e.target.closest('#tap-for-audio-prompt'))) return;
            if (performance.now() - lastAudioUnlockClickTime < 550) return;
            advanceToNextStep(true);
        });
    }

    function playScriptStep(index) {
        if (typeTimer) clearInterval(typeTimer);
        if (advanceTimer) clearTimeout(advanceTimer);

        currentStepIndex = index;
        const stepObj = scriptSteps[index];
        if (!stepObj) return;

        positionDialogueAbove(stepObj.id);
        setSpeakingHighlight(stepObj.id);

        if (dialogueSpeaker) dialogueSpeaker.textContent = stepObj.speaker;
        if (dialogueText) dialogueText.textContent = '';
        if (dialogueHint) {
            dialogueHint.textContent = sequenceComplete ? 'CLICK ANY GUIDE TO CHAT' : 'NEXT \u25B6';
        }
        if (dialogue) dialogue.classList.add('show');

        let charIdx = 0;
        isTyping = true;
        startCharacterTalkAnim(stepObj.id);

        typeTimer = setInterval(() => {
            charIdx++;
            if (dialogueText) {
                dialogueText.textContent = stepObj.text.slice(0, charIdx);
            }
            const curChar = stepObj.text[charIdx - 1];
            playDialogueCharTick(curChar, charIdx);
            if (charIdx >= stepObj.text.length) {
                finishCurrentStepTyping();
            }
        }, 35);
    }

    function skipEntireIntro() {
        dismissTapForAudioPrompt();
        clearSynthHelloTimers();
        if (typeTimer) clearInterval(typeTimer);
        if (advanceTimer) clearTimeout(advanceTimer);
        if (introTransitionTimer) {
            clearTimeout(introTransitionTimer);
            introTransitionTimer = null;
        }
        if (introCraneTimer) {
            clearTimeout(introCraneTimer);
            introCraneTimer = null;
        }
        isTyping = false;
        inPrologue = false;
        isThrowingAtO = false;
        sequenceComplete = true;
        jamesHasExited = true;
        isTransitioningExit = false;

        const introVideoEl = document.getElementById('rc-cinema-intro-video');
        if (introVideoEl) {
            try {
                introVideoEl.pause();
                introVideoEl.muted = true;
                introVideoEl.classList.add('video-fade-out');
            } catch (_) {}
        }
        if (window.__rcEarlyIntroSource) {
            try { window.__rcEarlyIntroSource.stop(); } catch (_) {}
            window.__rcEarlyIntroSource = null;
        }
        const autoIfr = document.getElementById('rc-autoplay-audio-iframe');
        if (autoIfr) {
            try { autoIfr.src = 'about:blank'; autoIfr.remove(); } catch (_) {}
        }
        const introBgVideoEl = document.getElementById('rc-cinema-intro-bg-video');
        if (introBgVideoEl) {
            try {
                introBgVideoEl.pause();
                introBgVideoEl.classList.add('video-fade-out');
            } catch (_) {}
        }
        if (prebuiltIntroAudio) {
            try {
                prebuiltIntroAudio.pause();
                prebuiltIntroAudio.muted = true;
                prebuiltIntroAudio.volume = 0;
                prebuiltIntroAudio.currentTime = 0;
                prebuiltIntroAudio.removeAttribute('autoplay');
            } catch (_) {}
        }
        if (nativeIntroAudioActive) {
            nativeIntroAudioActive = false;
            triggerNativeServerAudio('stop');
        }
        if (introGain && lofiCtx && lofiCtx.state === 'running') {
            try {
                introGain.gain.cancelScheduledValues(lofiCtx.currentTime);
                introGain.gain.setValueAtTime(0.0001, lofiCtx.currentTime);
            } catch (_) {}
        }

        sessionStorage.setItem('rc_intro_seen', '1');
        sessionStorage.setItem('rc_lofi_active', '1');

        triggerOSabotageEffect(false);
        if (holoGlitchTimer) {
            clearTimeout(holoGlitchTimer);
            holoGlitchTimer = null;
        }
        if (crewWalkInOutroTimer) {
            clearTimeout(crewWalkInOutroTimer);
            crewWalkInOutroTimer = null;
        }
        if (crewWalkAlongsideRaf) {
            cancelAnimationFrame(crewWalkAlongsideRaf);
            crewWalkAlongsideRaf = null;
        }
        if (turntableFinaleSpinTimer) {
            clearTimeout(turntableFinaleSpinTimer);
            turntableFinaleSpinTimer = null;
        }
        turntableActive = false;
        hideActionBackdropFlash();
        stopOwlTalkAnim();
        stopCharacterTalkAnim();
        stopSynVoiceLine(false);
        stopHoloEmotionalScore(0.15);
        if (document.body) {
            document.body.classList.remove('holo-journey-active', 'holo-pitch-black');
        }
        if (owlWalkRaf) {
            cancelAnimationFrame(owlWalkRaf);
            owlWalkRaf = null;
        }
        holoCanvasActive = false;
        if (holoCanvasRaf) {
            cancelAnimationFrame(holoCanvasRaf);
            holoCanvasRaf = null;
        }
        if (villainProjectile) {
            villainProjectile.style.opacity = '0';
        }

        if (TEASER_COMING_SOON_MODE) {
            // Jump directly to the Center-Stage Synth "Coming Soon 11/14" Finale on the 3D Stage Diorama!
            if (holoStage) {
                holoStage.classList.remove('dematerialize', 'pitch-black-opening', 'holo-stage-thunder-shake');
                holoStage.classList.add('active', 'outro-welcome-crew');
            }
            if (owlActorEl) {
                owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-in', 'holo-beam-out', 'holo-glitch-in', 'walking-to-center');
                owlActorEl.classList.add('center-stage-coming-soon');
            }
            setOwlButlerPose('talk2');
            if (synthSteampunkComingSoonEl) {
                synthSteampunkComingSoonEl.classList.add('visible');
            }
            if (document.body) {
                document.body.classList.remove('cinema-intro-active', 'holo-journey-active', 'holo-pitch-black', 'syn-in-background', 'rc-logged-in-home');
                document.body.classList.add('diorama-reveal-active', 'coming-soon-finale-active');
            }
            if (heroContainer) {
                heroContainer.classList.remove('cinematic-center', 'cinema-reveal-stage');
            }
            shiftLogoOutOfWay();
            setSpeakingHighlight(null);
            if (dialogue) dialogue.classList.remove('show');
            if (skipIntroBtn) skipIntroBtn.classList.add('hidden');
            startSoftLofiMusic();
            // Play Synth's "Coming soon... 11/14" voice line when skipping straight to the finale
            if (synVoicePool[8]) {
                try {
                    synVoicePool[8].currentTime = 0;
                    synVoicePool[8].volume = 1.0;
                    synVoicePool[8].play().catch(() => {});
                } catch (_) {}
            }
            setTimeout(() => {
                setOwlButlerPose('idle');
            }, 3200);
            return;
        }

        if (holoStage) {
            holoStage.classList.remove('active', 'dematerialize', 'pitch-black-opening', 'outro-welcome-crew', 'sanctuary-living-backdrop');
        }
        if (owlActorEl) {
            owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-in', 'holo-beam-out', 'holo-glitch-in', 'center-stage-coming-soon', 'walking-to-center');
        }
        if (synthSteampunkComingSoonEl) {
            synthSteampunkComingSoonEl.classList.remove('visible');
        }

        computeTargetPositions(true, false);
        if (stage) {
            stage.classList.add('syn-exited');
        }
        if (document.body) {
            document.body.classList.remove('diorama-reveal-active', 'coming-soon-finale-active', 'syn-in-background');
        }
        if (crewActors.james) {
            crewActors.james.arrived = true;
            crewActors.james.posX = window.innerWidth + 220;
            crewActors.james.el.style.transform = `translate3d(${crewActors.james.posX}px, 0, 0)`;
            crewActors.james.el.style.opacity = '0';
            crewActors.james.el.style.pointerEvents = 'none';
        }
        friendsOnlyOrder.forEach((id) => {
            const actor = crewActors[id];
            if (!actor) return;
            actor.movingToStation = false;
            actor.arrived = true;
            actor.posX = actor.targetX;
            actor.posY = actor.targetY || 0;
            actor.currentScale = actor.targetScale || 1;
            actor.el.style.opacity = '1';
            actor.el.style.pointerEvents = 'auto';
            actor.el.style.zIndex = String(actor.targetZIndex || '');
            actor.el.style.filter = '';
            actor.el.style.transform = `translate3d(${actor.posX}px, ${actor.posY}px, 0) scale(${actor.currentScale})`;
            setActorFacing(id, false);
            setActorPose(id, 'idle');
            revealLinkFor(id);
        });

        const wasCinemaIntro = document.body && (document.body.classList.contains('cinema-intro-active') || document.body.classList.contains('cinema-logo-handover'));
        const fgIntroVid = document.getElementById('rc-cinema-intro-video');
        if (fgIntroVid) fgIntroVid.classList.add('video-fade-out');
        const bgIntroVid = document.getElementById('rc-cinema-intro-bg-video');
        if (bgIntroVid) bgIntroVid.classList.add('video-fade-out');

        if (document.body) {
            document.body.classList.remove('cinema-intro-active', 'cinema-logo-handover', 'holo-journey-active', 'diorama-reveal-active', 'coming-soon-finale-active', 'syn-in-background');
            document.body.classList.add('rc-logged-in-home');
        }
        if (heroContainer) {
            heroContainer.classList.remove('cinematic-center', 'cinema-reveal-stage');
        }
        if (wasCinemaIntro && !window.__rcSkipIntroOnLoad && !window.__rcIsLoggedIn && !window.__rcCameFromInternal && typeof window.replaySwoopIntro === 'function') {
            window.replaySwoopIntro();
        }
        shiftLogoOutOfWay();
        setSpeakingHighlight(null);
        if (dialogue) dialogue.classList.remove('show');
        if (skipIntroBtn) skipIntroBtn.classList.add('hidden');
        startSoftLofiMusic();
    }

    if (skipIntroBtn) {
        skipIntroBtn.addEventListener('click', skipEntireIntro);
    }

    window.__rcUnlockFullSiteForAdmin = function () {
        window.__rcIsLoggedIn = true;
        window.__rcSkipIntroOnLoad = true;
        window.__rcComingSoonPreview = false;
        TEASER_COMING_SOON_MODE = false;
        syncTeaserModePrologueState();
        if (document.body) {
            document.body.classList.remove('rc-coming-soon-preview');
        }
        if (heroContainer) {
            heroContainer.classList.add('no-transition');
        }
        skipEntireIntro();
        if (typeof window.completeSwoopIntroImmediately === 'function') {
            window.completeSwoopIntroImmediately();
        }
    };

    window.__rcLockSiteToTeaserMode = function () {
        window.__rcIsLoggedIn = false;
        window.__rcComingSoonPreview = false;
        TEASER_COMING_SOON_MODE = false;
        syncTeaserModePrologueState();
        skipEntireIntro();
        if (typeof window.completeSwoopIntroImmediately === 'function') {
            window.completeSwoopIntroImmediately();
        }
    };

    if (owlActorEl) {
        owlActorEl.addEventListener('click', (e) => {
            if (!sequenceComplete || !TEASER_COMING_SOON_MODE) return;
            e.stopPropagation();
            setOwlButlerPose('talk2');
            if (synVoicePool[8]) {
                try {
                    synVoicePool[8].currentTime = 0;
                    synVoicePool[8].volume = 1.0;
                    synVoicePool[8].play().catch(() => {});
                } catch (_) {}
            }
            setTimeout(() => {
                setOwlButlerPose('idle');
            }, 3200);
        });
    }

    // Seamless Subpage Viewport so Lofi music NEVER stops when navigating to Shop, Arcade, Culture, Creators, or back Home!
    window.__rcLofiHostActive = true;
    let subpageFrame = null;

    function openSeamlessSubpage(url, pushHistory = true) {
        try {
            sessionStorage.setItem('rc_intro_seen', '1');
            sessionStorage.setItem('rc_from_internal', '1');
            sessionStorage.setItem('rc_lofi_active', '1');
            sessionStorage.removeItem('rc_shop_bag_count');
        } catch (_) {}
        dismissTapForAudioPrompt();
        const targetUrl = url.indexOf('?') === -1 ? (url + '?v=206') : (url.indexOf('v=') === -1 ? (url + '&v=206') : url);
        window.location.href = targetUrl;
    }

    window.__rcCloseSubpage = function (pushHistory = true) {
        sessionStorage.setItem('rc_from_internal', '1');
        if (document.body) {
            document.body.classList.remove('subpage-open');
        }
        if (subpageFrame) {
            subpageFrame.style.opacity = '0';
            subpageFrame.style.pointerEvents = 'none';
            setTimeout(() => {
                if (subpageFrame && subpageFrame.style.opacity === '0') {
                    subpageFrame.style.display = 'none';
                }
            }, 220);
        }
        if (pushHistory && window.history && window.history.pushState) {
            window.history.pushState({ subpage: null }, '', 'index.html');
        }
        // Recalculate crew positions in case window resized while inside Shop
        computeTargetPositions(true);
        friendsOnlyOrder.forEach((id) => {
            const actor = crewActors[id];
            if (actor) {
                actor.posX = actor.targetX;
                actor.posY = actor.targetY || 0;
                actor.currentScale = actor.targetScale || 1;
                actor.el.style.transform = `translate3d(${actor.posX}px, ${actor.posY}px, 0) scale(${actor.currentScale})`;
            }
        });
    };

    window.addEventListener('popstate', (e) => {
        if (subpageFrame && subpageFrame.style.display !== 'none') {
            try {
                if (
                    subpageFrame.contentWindow &&
                    typeof subpageFrame.contentWindow.__rcShouldInterceptExitToHome === 'function' &&
                    subpageFrame.contentWindow.__rcShouldInterceptExitToHome()
                ) {
                    const activeSubUrl = (subpageFrame.contentWindow.location.pathname || '').split('/').pop() || 'hat_preview.html';
                    if (window.history && window.history.pushState) {
                        window.history.pushState({ subpage: activeSubUrl }, '', activeSubUrl);
                    }
                    subpageFrame.contentWindow.__rcTriggerUpsetCutscene(() => {
                        window.__rcCloseSubpage(true);
                    });
                    return;
                }
            } catch (_) {}
            window.__rcCloseSubpage(false);
            return;
        }
        if (e.state && e.state.subpage) {
            openSeamlessSubpage(e.state.subpage, false);
        }
    });

    // Intercept clicks on the 4 character guide links so Lofi music plays continuously without page-unload interruption
    document.querySelectorAll('.tutorial-choice-btn').forEach((linkEl) => {
        linkEl.addEventListener('click', (e) => {
            const href = linkEl.getAttribute('href');
            if (!href) return;
            e.preventDefault();
            openSeamlessSubpage(href, true);
        });
    });

    if (dialogue) {
        dialogue.addEventListener('click', () => {
            if (isTyping) {
                finishCurrentStepTyping();
            } else if (!sequenceComplete) {
                advanceToNextStep();
            } else {
                dialogue.classList.remove('show');
                setSpeakingHighlight(null);
            }
        });
    }

    function triggerJiggleImpulse() {}

    // Allow clicking any character after intro to hear their line, and switch to their signature role pose on mouse hover!
    crewOrder.forEach((id) => {
        const actor = crewActors[id];
        if (!actor || !actor.el) return;

        actor.el.addEventListener('mouseenter', () => {
            if (!actor.arrived || isTransitioningExit) return;
            actor.isHovered = true;
            actor.el.classList.add('hovered');
            if (id !== 'james') {
                setActorPose(id, 'talk2');
                triggerJiggleImpulse(id, (Math.random() - 0.5) * 65, -110);
            }
        });

        actor.el.addEventListener('mouseleave', () => {
            actor.isHovered = false;
            actor.el.classList.remove('hovered');
            if (!actor.arrived || isTransitioningExit) return;
            const activeStep = !inPrologue && isTyping ? scriptSteps[currentStepIndex] : null;
            if (!activeStep || activeStep.id !== id) {
                setActorPose(id, id === 'james' ? 'sip' : 'idle');
                triggerJiggleImpulse(id, (Math.random() - 0.5) * 35, -55);
            }
        });

        actor.el.addEventListener('click', (e) => {
            if (e.target.closest('a')) return; // let link clicks navigate naturally
            triggerJiggleImpulse(id, (Math.random() - 0.5) * 85, -145);
            if (!sequenceComplete) return;
            const stepIndex = scriptSteps.findIndex((s) => s.id === id);
            if (stepIndex !== -1) {
                playScriptStep(stepIndex);
            }
        });
    });

    const jamesWalkCycle = ['walk1', 'walk2', 'exit', 'walk2'];
    const friendWalkCycle = ['walk1', 'walk2', 'walk3', 'walk2'];
    let stepTimer = 0;
    const STEP_DURATION = 165;
    const WALK_SPEED = Math.max(175, Math.min(225, window.innerWidth * 0.145));
    const VILLAIN_WALK_SPEED = Math.max(210, Math.min(275, window.innerWidth * 0.18));
    let lastTime = null;
    state = cameFromInternalPage ? 'GREETING' : 'LOGO_ZOOM_OUT';

    // Whenever someone is logged in, NEVER play the intro video or queue any intro animation (even on Reload).
    if (isAnyUserLoggedIn() || window.__rcSkipIntroOnLoad || (!isReload && cameFromInternalPage)) {
        sessionStorage.removeItem('rc_from_internal');
        window.__rcSkipIntroOnLoad = true;
        window.__rcIsLoggedIn = isAnyUserLoggedIn();
        if (heroContainer) {
            heroContainer.classList.add('no-transition');
        }
        state = 'GREETING';
        skipEntireIntro();
        if (typeof window.completeSwoopIntroImmediately === 'function') {
            window.completeSwoopIntroImmediately();
        }
        return;
    }
    if (isReload) {
        sessionStorage.removeItem('rc_from_internal');
    }



    // Fresh Movie Studio Intro: Start with widescreen cinema letterbox + 3D emblem & RETROCANOPY title reveal in center,
    // then crane/zoom out to top of screen before the character story arc begins!
    if (document.body) {
        document.body.classList.add('cinema-intro-active');
    }
    if (heroContainer) {
        heroContainer.classList.remove('shifted-up');
        heroContainer.classList.add('cinematic-center', 'cinema-reveal-stage');
    }

    computeTargetPositions();
    crewOrder.forEach((id, idx) => {
        const actor = crewActors[id];
        if (!actor) return;
        actor.arrived = false;
        // Guarantee every single crew member starts 100% off-screen to the left (posX < -actor.width)
        actor.posX = -actor.width - 35 - (crewOrder.length - 1 - idx) * 95;
        actor.el.style.opacity = '0';
        actor.el.style.pointerEvents = 'none';
        actor.el.style.transform = `translate3d(${actor.posX}px, 0, 0)`;
        setActorPose(id, 'walk1');
    });

    window.addEventListener('resize', () => {
        if (inPrologue) {
            anchorStationaryOwlSpot();
            if (currentPrologueIndex >= 9) {
                computeTargetPositions(true, true);
                friendsOnlyOrder.forEach((id) => {
                    const actor = crewActors[id];
                    if (actor && actor.arrived) {
                        actor.posX = actor.targetX;
                        actor.posY = actor.targetY || 0;
                        actor.currentScale = actor.targetScale || 1;
                        actor.el.style.zIndex = String(actor.targetZIndex || '');
                        actor.el.style.transform = `translate3d(${actor.posX}px, ${actor.posY}px, 0) scale(${actor.currentScale})`;
                    }
                });
            }
            return;
        }
        computeTargetPositions(true);
        crewOrder.forEach((id) => {
            const actor = crewActors[id];
            if (actor && actor.arrived) {
                actor.posX = actor.targetX;
                actor.posY = actor.targetY || 0;
                actor.currentScale = actor.targetScale || 1;
                actor.el.style.zIndex = String(actor.targetZIndex || '');
                actor.el.style.transform = `translate3d(${actor.posX}px, ${actor.posY}px, 0) scale(${actor.currentScale})`;
            }
        });
        if (state === 'GREETING') {
            shiftLogoOutOfWay();
            const activeStep = scriptSteps[currentStepIndex];
            if (activeStep) positionDialogueAbove(activeStep.id);
        }
    });

    function startCrewWalkIn() {
        computeTargetPositions(false);
        const targetWalkSeconds = 2.65;
        crewOrder.forEach((id, idx) => {
            const actor = crewActors[id];
            if (!actor) return;
            actor.arrived = false;
            // Every single character starts completely off-screen left (posX <= -actor.width - 30) so nobody pops onto the stage!
            actor.posX = -actor.width - 30 - (crewOrder.length - 1 - idx) * 90;
            const dist = Math.max(180, actor.targetX - actor.posX);
            actor.walkInSpeed = dist / (targetWalkSeconds + idx * 0.06);
            actor.el.style.opacity = '1';
            actor.el.style.pointerEvents = 'auto';
            actor.el.style.transform = `translate3d(${actor.posX}px, 0, 0)`;
            setActorPose(id, 'walk1');
        });
        state = 'WALK_IN';
        stepTimer = 0;
        lastTime = performance.now();
        requestAnimationFrame(stepWalkIn);
    }

    function stepWalkIn(now) {
        if (!lastTime) lastTime = now;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (state === 'WALK_IN') {
            stepTimer += dt * 1000;
            const advanceFrame = stepTimer >= STEP_DURATION;
            if (advanceFrame) stepTimer = 0;

            let allArrived = true;
            crewOrder.forEach((id) => {
                const actor = crewActors[id];
                if (!actor) return;
                if (!actor.arrived) {
                    const spd = actor.walkInSpeed || WALK_SPEED;
                    actor.posX += spd * dt;
                    if (actor.posX >= actor.targetX) {
                        actor.posX = actor.targetX;
                        actor.arrived = true;
                        if (id === 'james') {
                            showJamesFrame('sip');
                        } else {
                            setActorPose(id, actor.isHovered ? 'talk2' : 'idle');
                        }
                    } else {
                        allArrived = false;
                        if (advanceFrame) {
                            actor.walkFrame++;
                            if (id === 'james') {
                                showJamesFrame(jamesWalkCycle[actor.walkFrame % jamesWalkCycle.length]);
                            } else {
                                setActorPose(id, friendWalkCycle[actor.walkFrame % friendWalkCycle.length]);
                            }
                        }
                    }
                    actor.el.style.transform = `translate3d(${actor.posX.toFixed(1)}px, 0, 0)`;
                }
            });

            if (allArrived) {
                state = 'GREETING';
                shiftLogoOutOfWay();
                // James sips his drink and starts Step 0 (introducing the website & his friends!)
                setTimeout(() => {
                    playScriptStep(0);
                }, 350);
                return;
            }
            requestAnimationFrame(stepWalkIn);
        }
    }

    /**
     * Multi-Act Synthwave Cinema Studio Logo Score locked to the visual intro clock
     */
    function fadeIntroAudio() {
        if (nativeIntroAudioActive) {
            nativeIntroAudioActive = false;
            triggerNativeServerAudio('stop');
        }
        const introVid = document.getElementById('rc-cinema-intro-video');
        if (introVid && !introVid.paused && !introVid.muted) {
            let vVol = introVid.volume;
            const vFade = setInterval(() => {
                vVol = Math.max(0, vVol - 0.08);
                try { introVid.volume = vVol; } catch (_) {}
                if (vVol <= 0) {
                    clearInterval(vFade);
                    try { introVid.muted = true; } catch (_) {}
                }
            }, 70);
        }
        if (window.__rcEarlyIntroGain && window.__rcEarlyAudioCtx && window.__rcEarlyAudioCtx.state === 'running') {
            try {
                window.__rcEarlyIntroGain.gain.linearRampToValueAtTime(0.0001, window.__rcEarlyAudioCtx.currentTime + 0.8);
            } catch (_) {}
        }
        if (introGain && lofiCtx && lofiCtx.state === 'running') {
            try {
                introGain.gain.cancelScheduledValues(lofiCtx.currentTime);
                introGain.gain.linearRampToValueAtTime(0.0001, lofiCtx.currentTime + 2.2);
            } catch (_) {}
        }
        if (activeWebAudioFallbackMode === 'intro' && activeWebAudioFallbackGain && lofiCtx && lofiCtx.state === 'running') {
            try {
                activeWebAudioFallbackGain.gain.cancelScheduledValues(lofiCtx.currentTime);
                activeWebAudioFallbackGain.gain.linearRampToValueAtTime(0.0001, lofiCtx.currentTime + 1.4);
            } catch (_) {}
        }
        if (prebuiltIntroAudio && !prebuiltIntroAudio.paused && !prebuiltIntroAudio._playingSynFallback) {
            if (introFadeTimer) clearInterval(introFadeTimer);
            let fadeVol = prebuiltIntroAudio.volume;
            introFadeTimer = setInterval(() => {
                if (prebuiltIntroAudio._playingSynFallback) {
                    clearInterval(introFadeTimer);
                    introFadeTimer = null;
                    return;
                }
                fadeVol = Math.max(0, fadeVol - 0.06);
                try {
                    prebuiltIntroAudio.volume = fadeVol;
                } catch (_) {}
                if (fadeVol <= 0) {
                    clearInterval(introFadeTimer);
                    introFadeTimer = null;
                    if (!prebuiltIntroAudio._playingSynFallback) {
                        try { prebuiltIntroAudio.pause(); } catch (_) {}
                    }
                }
            }, 90);
        }
    }

    let introLogoHoldStarted = false;
    function finishIntroWithLogoHold(holdLogoMs = 60) {
        if (sequenceComplete || introCraneTimer || introLogoHoldStarted) return;
        introLogoHoldStarted = true;
        if (introTransitionTimer) {
            clearTimeout(introTransitionTimer);
            introTransitionTimer = null;
        }
        // Seamless handover: cross-dissolve directly from the intro video into the 3D Living Tree Sanctuary stage!
        introTransitionTimer = setTimeout(() => {
            if (sequenceComplete) return;
            const fgVid = document.getElementById('rc-cinema-intro-video');
            if (fgVid) fgVid.classList.add('video-fade-out');
            const bgVid = document.getElementById('rc-cinema-intro-bg-video');
            if (bgVid) bgVid.classList.add('video-fade-out');
            fadeIntroAudio();
            skipEntireIntro();
        }, Math.min(80, holdLogoMs));
    }

    function scheduleIntroTransition(holdMs = 20200) {
        if (introTransitionScheduled || sequenceComplete) return;
        introTransitionScheduled = true;
        if (introTransitionTimer) clearTimeout(introTransitionTimer);
        if (introCraneTimer) clearTimeout(introCraneTimer);

        const introVideoEl = document.getElementById('rc-cinema-intro-video');
        const rate = 1.0;

        if (introVideoEl) {
            try {
                introVideoEl.classList.remove('video-fade-out');
                if (!introHtmlAudioStarted && !tapForAudioDismissed) {
                    introVideoEl.muted = true;
                }
                introVideoEl.defaultPlaybackRate = rate;
                introVideoEl.playbackRate = rate;
                if (introVideoEl.paused) {
                    introVideoEl.play().catch(() => {});
                }
            } catch (_) {}

            if (!introVideoEl._playRetryBound) {
                introVideoEl._playRetryBound = true;
                const retryPlay = () => {
                    if (!sequenceComplete && !window.__rcSkipIntroOnLoad && !introLogoHoldStarted && introVideoEl.paused) {
                        const dur = introVideoEl.duration || 20;
                        if (introVideoEl.currentTime < dur - 0.25) {
                            try { introVideoEl.play().catch(() => {}); } catch (_) {}
                        }
                    }
                };
                introVideoEl.addEventListener('loadeddata', retryPlay);
                introVideoEl.addEventListener('canplay', retryPlay);
                introVideoEl.addEventListener('pause', retryPlay);
            }

            if (!introVideoEl._endedBound) {
                introVideoEl._endedBound = true;
                introVideoEl.addEventListener('ended', () => {
                    if (!sequenceComplete) {
                        finishIntroWithLogoHold(180);
                    }
                });
                introVideoEl.addEventListener('timeupdate', () => {
                    if (!sequenceComplete && introVideoEl.duration > 1 && introVideoEl.currentTime >= introVideoEl.duration - 0.15) {
                        finishIntroWithLogoHold(180);
                    }
                });
            }
        }

        const armSafetyTimer = () => {
            if (sequenceComplete) return;
            if (introTransitionTimer) clearTimeout(introTransitionTimer);
            // Safety fallback timer only starts AFTER video is actually playing (20.2s)
            introTransitionTimer = setTimeout(() => {
                if (sequenceComplete) return;
                finishIntroWithLogoHold(250);
            }, holdMs);
        };

        if (introVideoEl && !introVideoEl.paused) {
            armSafetyTimer();
        } else if (introVideoEl) {
            introVideoEl.addEventListener('playing', armSafetyTimer, { once: true });
            // Ultimate fallback if video fails to load on slow connection
            introTransitionTimer = setTimeout(() => {
                if (sequenceComplete) return;
                if (!introVideoEl || introVideoEl.paused || introVideoEl.currentTime < 0.2) {
                    finishIntroWithLogoHold(200);
                }
            }, 28000);
        } else {
            armSafetyTimer();
        }
    }

    // Schedule the title screen progression immediately — no click required
    scheduleIntroTransition(20200);

    function playIntroAudio() {
        playCinemaStudioLogoSwell();
    }

    function playCinemaStudioLogoSwell() {
        if (sequenceComplete || state !== 'LOGO_ZOOM_OUT') return;

        // Play the single pre-rendered Title Screen audio track (assets/intro_theme.mp3?v=283) —
        // do NOT layer a second Web Audio synth copy on top so the logo audio never plays twice!
        tryStartIntroHtmlAudio(false);
    }

    /**
     * In-Page Title Screen Replay on F5 / Ctrl+R:
     * Since the keydown event is a trusted user gesture inside the live document,
     * replaying the Title Screen in-page guarantees 100% immediate unmuted audio on every refresh!
     */
    function replayTitleScreenFromStart() {
        try {
            clearSynthHelloTimers();
            if (typeTimer) { clearInterval(typeTimer); typeTimer = null; }
            if (advanceTimer) { clearTimeout(advanceTimer); advanceTimer = null; }
            if (introTransitionTimer) { clearTimeout(introTransitionTimer); introTransitionTimer = null; }
            if (introCraneTimer) { clearTimeout(introCraneTimer); introCraneTimer = null; }
            if (holoGlitchTimer) { clearTimeout(holoGlitchTimer); holoGlitchTimer = null; }
            if (crewWalkInOutroTimer) { clearTimeout(crewWalkInOutroTimer); crewWalkInOutroTimer = null; }
            if (turntableFinaleSpinTimer) { clearTimeout(turntableFinaleSpinTimer); turntableFinaleSpinTimer = null; }
            if (owlPoseCueTimer) { clearTimeout(owlPoseCueTimer); owlPoseCueTimer = null; }
            if (introFadeTimer) { clearInterval(introFadeTimer); introFadeTimer = null; }
            if (holoCanvasRaf) { cancelAnimationFrame(holoCanvasRaf); holoCanvasRaf = null; }
            if (crewWalkAlongsideRaf) { cancelAnimationFrame(crewWalkAlongsideRaf); crewWalkAlongsideRaf = null; }
            holoCanvasActive = false;
            stopOwlTalkAnim();
            stopCharacterTalkAnim();
            stopSynVoiceLine(true);
            stopHoloEmotionalScore(0.05, true);
            hideActionBackdropFlash();

            window.__rcSkipIntroOnLoad = false;
            sessionStorage.removeItem('rc_from_internal');
            sequenceComplete = false;
            inPrologue = false;
            currentPrologueIndex = -1;
            isThrowingAtO = false;
            isRepairingO = false;
            isTyping = false;
            introPlayPending = false;
            introGestureSynced = false;
            synPlayPending = false;
            synGestureSynced = false;
            if (nativeIntroAudioActive || nativeLofiAudioActive) {
                nativeIntroAudioActive = false;
                nativeLofiAudioActive = false;
                triggerNativeServerAudio('stop');
            }
            cinemaSwellPlayed = false;
            introHtmlAudioStarted = false;
            introTransitionScheduled = false;
            introLogoHoldStarted = false;
            state = 'LOGO_ZOOM_OUT';
            introStartPerfNow = performance.now();

            // Silence Lofi while Title Screen plays from the beginning
            if (lofiFallbackAudio && !lofiFallbackAudio.paused) {
                try { lofiFallbackAudio.pause(); lofiFallbackAudio.currentTime = 0; } catch (_) {}
            }
            if (lofiMasterGain && lofiCtx && lofiCtx.state === 'running') {
                try {
                    lofiMasterGain.gain.cancelScheduledValues(lofiCtx.currentTime);
                    lofiMasterGain.gain.setValueAtTime(0.0001, lofiCtx.currentTime);
                } catch (_) {}
            }
            isLofiPlaying = false;
            lofiStarted = false;
            if (lofiLoopTimer) { clearInterval(lofiLoopTimer); lofiLoopTimer = null; }
            if (lofiMusicBtn) lofiMusicBtn.classList.remove('visible', 'playing');

            // Reset cutscene stage & dialogue & crew actors back off-stage left
            if (holoStage) {
                holoStage.classList.remove('active', 'dematerialize', 'pitch-black-opening', 'outro-welcome-crew', 'sanctuary-living-backdrop', 'holo-stage-thunder-shake');
            }
            if (owlActorEl) {
                owlActorEl.classList.remove('pre-glitch-hidden', 'holo-beam-in', 'holo-beam-out', 'holo-glitch-in', 'center-stage-coming-soon', 'walking-to-center');
            }
            if (stage) {
                stage.classList.remove('syn-exited');
            }
            if (dialogue) dialogue.classList.remove('show');
            if (skipIntroBtn) skipIntroBtn.classList.remove('hidden');
            if (flickerO) {
                flickerO.classList.remove('sabotaged', 'impact-flash', 'repair-flash');
                flickerO.classList.add('repaired-solid');
            }
            Object.keys(crewActors).forEach((id) => {
                const a = crewActors[id];
                if (!a || !a.el) return;
                a.arrived = false;
                a.movingToStation = false;
                a.posX = -520;
                a.el.style.opacity = '0';
                a.el.style.pointerEvents = 'none';
                a.el.style.transform = 'translate3d(-520px, 0, 0)';
                a.el.classList.remove('visible', 'speaking-focus', 'speaking-dim', 'walking', 'facing-left', 'crew-glitch-in');
                if (a.linkSlot) a.linkSlot.classList.remove('revealed');
            });

            // Restart Intro Video from 0.0s
            const introVideoReplayEl = document.getElementById('rc-cinema-intro-video');
            if (introVideoReplayEl) {
                try {
                    introVideoReplayEl.classList.remove('video-fade-out');
                    introVideoReplayEl.currentTime = 0;
                    introVideoReplayEl.play().catch(() => {});
                } catch (_) {}
            }
            const introBgVideoReplayEl = document.getElementById('rc-cinema-intro-bg-video');
            if (introBgVideoReplayEl) {
                try {
                    introBgVideoReplayEl.classList.remove('video-fade-out');
                    introBgVideoReplayEl.currentTime = 0;
                    introBgVideoReplayEl.play().catch(() => {});
                } catch (_) {}
            }
            if (document.body) {
                document.body.classList.remove('cinema-logo-handover', 'intro-awaiting-audio', 'syn-in-background', 'holo-pitch-black', 'holo-journey-active', 'diorama-reveal-active', 'coming-soon-finale-active');
                document.body.classList.add('cinema-intro-active');
            }
            if (heroContainer) {
                heroContainer.classList.remove('logo-shifted-up', 'post-intro-layout', 'shifted-up', 'title-fade-to-black');
                heroContainer.classList.add('intro-anim-reset', 'cinematic-center', 'cinema-reveal-stage');
                void heroContainer.offsetWidth; // Force reflow so CSS keyframe animations restart cleanly at 0.0s
                heroContainer.classList.remove('intro-anim-reset');
            }

            // Immediately start Title Screen audio from 0.0s inside the trusted keydown gesture!
            if (prebuiltIntroAudio) {
                try {
                    prebuiltIntroAudio.pause();
                    prebuiltIntroAudio._playingSynFallback = false;
                    prebuiltIntroAudio._playingLofiFallback = false;
                    if (!prebuiltIntroAudio.src || prebuiltIntroAudio.src.indexOf('intro_theme') === -1) {
                        prebuiltIntroAudio.src = 'assets/intro_theme.mp3?v=283';
                    }
                    prebuiltIntroAudio.loop = false;
                    prebuiltIntroAudio.muted = false;
                    prebuiltIntroAudio.volume = 0.88;
                    prebuiltIntroAudio.currentTime = 0;
                } catch (_) {}
            }
            if (synJourneyAudioEl) {
                try {
                    synJourneyAudioEl.pause();
                    synJourneyAudioEl.muted = false;
                    synJourneyAudioEl.volume = 0.95;
                    synJourneyAudioEl.currentTime = 0;
                } catch (_) {}
            }
            const ctx = ensureLofiAudioContext();
            if (ctx && ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            scheduleIntroTransition(20200);
            tryStartIntroHtmlAudio(true);
        } catch (err) {
            console.error('Replay intro error:', err);
        }
    }

    window.addEventListener('keydown', (e) => {
        if (isAnyUserLoggedIn() || window.__rcIsLoggedIn) return;
        const isF5 = (e.key === 'F5' || e.code === 'F5');
        const isCtrlR = ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'r' || e.key === 'R'));
        if (isF5 || isCtrlR) {
            e.preventDefault();
            e.stopImmediatePropagation();
            dismissTapForAudioPrompt();
            replayTitleScreenFromStart();
        }
    }, { capture: true });

    playCinemaStudioLogoSwell();
}

/**
 * Persistent Lofi Background Music on Subpages (Arcade, Culture, Creators, Organizations)
 */
function initSubpageLofiMusic() {
    if (document.getElementById('crew-stage')) return; // Handled by initGamerIntro on index.html

    try {
        sessionStorage.setItem('rc_intro_seen', '1');
        const curPath = (window.location.pathname || '').toLowerCase();
        const hasPilotLogin = Boolean(localStorage.getItem('rc_current_user_v2') || localStorage.getItem('rc_botpit_active_user_v1'));
        if (localStorage.getItem('rc_is_admin_v1') !== 'true' && !hasPilotLogin && !curPath.includes('shibuya_bot_pit')) {
            try {
                sessionStorage.removeItem('rc_from_internal');
                sessionStorage.setItem('rc_bounced_unauth', '1');
            } catch (_) {}
            window.location.replace('index.html');
            return;
        }
        if (!window.RetroAuthHub && !document.querySelector('script[src*="auth_hub.js"]')) {
            const authScript = document.createElement('script');
            authScript.src = 'auth_hub.js?v=154';
            document.head.appendChild(authScript);
        }
    } catch (_) {}

    // If running inside the seamless parent Lofi host on index.html, parent audio is already playing continuously!
    try {
        if (window.parent && window.parent !== window && window.parent.__rcLofiHostActive) {
            document.addEventListener('click', (e) => {
                const link = e.target.closest('a[href]');
                if (!link) return;
                const href = link.getAttribute('href') || '';
                if (href === 'index.html' || href.endsWith('/index.html')) {
                    e.preventDefault();
                    window.parent.__rcCloseSubpage(true);
                }
            });
            return;
        }
    } catch (_) {}

    const subKhTracks = [
        { title: 'DEARLY BELOVED', src: 'assets/dearly_beloved.mp3?v=79' },
        { title: 'SANCTUARY', src: 'assets/kh_sanctuary.mp3?v=79' },
        { title: 'SUNSET', src: 'assets/kh_sunset.mp3?v=79' }
    ];
    let subTrackIdx = parseInt(sessionStorage.getItem('rc_kh_track') || '0', 10);
    if (isNaN(subTrackIdx) || subTrackIdx < 0 || subTrackIdx >= subKhTracks.length) subTrackIdx = 0;

    let btn = document.getElementById('lofi-music-btn');
    if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lofi-music-btn visible';
        btn.id = 'lofi-music-btn';
        btn.setAttribute('aria-label', 'Toggle Kingdom Hearts Background Music');
        btn.innerHTML = '<span class="lofi-eq" aria-hidden="true"><i></i><i></i><i></i></span><span id="lofi-music-label">DEARLY BELOVED</span>';
        document.body.appendChild(btn);
    }
    const labelEl = document.getElementById('lofi-music-label');

    let subpageAudio = null;
    let started = false;
    let muted = sessionStorage.getItem('rc_lofi_muted') === '1';

    function updateUI() {
        const playing = started && !muted;
        btn.classList.toggle('playing', playing);
        btn.classList.toggle('muted', muted);
        const curTrack = subKhTracks[subTrackIdx] || subKhTracks[0];
        if (labelEl) labelEl.textContent = muted ? 'MUSIC: OFF' : curTrack.title;
    }

    function startSubpageLoop(forceReload = false) {
        const curTrack = subKhTracks[subTrackIdx] || subKhTracks[0];
        if (!subpageAudio) {
            subpageAudio = new Audio(curTrack.src);
            subpageAudio.loop = true;
            subpageAudio.volume = 0.88;
        } else if (forceReload) {
            subpageAudio.pause();
            subpageAudio.src = curTrack.src;
            subpageAudio.load();
            subpageAudio.currentTime = 0;
        }
        started = true;
        sessionStorage.setItem('rc_lofi_active', '1');
        updateUI();
        if (!muted) {
            subpageAudio.muted = false;
            subpageAudio.volume = 0.88;
            subpageAudio.play().catch(() => {
                started = false;
                updateUI();
            });
        }
    }

    const resumeOnGesture = () => {
        if (!started || (subpageAudio && subpageAudio.paused && !muted)) {
            startSubpageLoop(false);
        }
    };

    window.addEventListener('pointerdown', resumeOnGesture, { passive: true });
    window.addEventListener('pointermove', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', resumeOnGesture, { passive: true });

    btn.addEventListener('click', () => {
        if (!started) {
            muted = false;
            sessionStorage.setItem('rc_lofi_muted', '0');
            startSubpageLoop(true);
            return;
        }
        if (muted) {
            muted = false;
            subTrackIdx = 0;
            sessionStorage.setItem('rc_lofi_muted', '0');
            sessionStorage.setItem('rc_kh_track', '0');
            startSubpageLoop(true);
        } else if (subTrackIdx + 1 < subKhTracks.length) {
            subTrackIdx++;
            sessionStorage.setItem('rc_kh_track', String(subTrackIdx));
            startSubpageLoop(true);
        } else {
            muted = true;
            sessionStorage.setItem('rc_lofi_muted', '1');
            if (subpageAudio) {
                subpageAudio.muted = true;
                subpageAudio.pause();
            }
            updateUI();
        }
    });

    startSubpageLoop();
}

/**
 * LOGGED-IN HOME PAGE SHOP & ARCADE SCROLLER
 * Top row: Continuously scrolls Retrocanopy Shop items right-to-left.
 * Bottom row: Continuously scrolls Retrocanopy Arcade games left-to-right (opposite direction).
 */
function initHomeShopScroller() {
    // =========================================================================
    // CONCEPT #1: MOLTEN-GOLD LIGHT-BLOOM 1-BY-1 CENTERPIECE SHOP CYCLER
    // Rule: 1 single best hero view per item (Hoodies/Shirts/Tops = BACK view;
    // Hats/Pants/Bags/Mats/Accessories = FRONT view).
    // =========================================================================
    window.RC_CENTERPIECE_SHOP_ITEMS = [
        {
            id: 'rc-hod-01-blk',
            plaque: 'BLACK HOODIE #01 • $50',
            aria: 'Black Hoodie #01 (Sovereign Sanctuary Back) — $50',
            sprite: 'assets/merch/store_1994/hoodie_01_black_back.webp?v=247',
            href: 'hoodie_preview.html?set=1&filter=hoodies&side=back'
        },
        {
            id: 'rc-hat-01-blk',
            plaque: 'BLACK SNAPBACK #01 • $36',
            aria: 'Black Snapback Hat #01 (3D Puff Gold) — $36',
            sprite: 'assets/merch/store_1994/hat_01_black.webp?v=247',
            href: 'hat_preview.html?set=1&filter=hats'
        },
        {
            id: 'rc-hod-12-blk',
            plaque: 'BLACK HOODIE #12 • $50',
            aria: 'Black Hoodie #12 (Royal Rope-Diamond 19|94 Back) — $50',
            sprite: 'assets/merch/store_1994/hoodie_12_black_back.webp?v=247',
            href: 'hoodie_preview.html?set=12&filter=hoodies&side=back'
        },
        {
            id: 'rc-hat-12-blk',
            plaque: 'BLACK SNAPBACK #12 • $36',
            aria: 'Black Snapback Hat #12 (Royal Diamond 19|94) — $36',
            sprite: 'assets/merch/store_1994/hat_12_black.webp?v=247',
            href: 'hat_preview.html?set=12&filter=hats'
        },
        {
            id: 'rc-tee-18-blk',
            plaque: 'BLACK TEE #18 • $30',
            aria: 'Black Heavy Cotton Tee #18 (Worldwide Orbital Studio Back) — $30',
            sprite: 'assets/merch/store_1994/shirt_18_black_back.webp?v=247',
            href: 'hoodie_preview.html?set=18&filter=shirts&side=back'
        },
        {
            id: 'rc-jog-18-blk',
            plaque: 'BLACK JOGGERS #18 • $52',
            aria: 'Black 10 oz. Heavyweight Joggers #18 (Worldwide Orbital Leg DTF) — $52',
            sprite: 'assets/merch/store_1994/jogger_18_black_front.webp?v=247',
            href: 'hoodie_preview.html?set=18&filter=joggers'
        },
        {
            id: 'rc-hod-19-blk',
            plaque: 'BLACK HOODIE #19 • $50',
            aria: 'Black Hoodie #19 (Swiss-Grid Architectural 1994 Back) — $50',
            sprite: 'assets/merch/store_1994/hoodie_19_black_back.webp?v=247',
            href: 'hoodie_preview.html?set=19&filter=hoodies&side=back'
        },
        {
            id: 'rc-hat-19-blk',
            plaque: 'BLACK SNAPBACK #19 • $36',
            aria: 'Black Snapback Hat #19 (12-Point Gold Compass Sunburst) — $36',
            sprite: 'assets/merch/store_1994/hat_19_black.webp?v=247',
            href: 'hat_preview.html?set=19&filter=hats'
        }
    ];

    const c1Showcase = document.getElementById('rc-c1-centerpiece-cycler');
    if (c1Showcase && !c1Showcase.dataset.rcC1Wired) {
        c1Showcase.dataset.rcC1Wired = '1';
        const c1Items = window.RC_CENTERPIECE_SHOP_ITEMS;
        const slidesStack = document.getElementById('rc-c1-slides-stack');
        const reflStack = document.getElementById('rc-c1-refl-stack');
        const dotsWrap = document.getElementById('rc-c1-phase-dots');
        const itemLink = document.getElementById('rc-c1-item-link');
        const pedLink = document.getElementById('rc-c1-pedestal-link');
        const plaqueLink = document.getElementById('rc-c1-plaque-link');
        const plaqueText = document.getElementById('rc-c1-plaque-text');
        const emberCanvas = document.getElementById('rc-c1-ember-canvas');

        // Ensure DOM slides, reflections, and dots stay 100% synced with RC_CENTERPIECE_SHOP_ITEMS
        if (slidesStack && reflStack && dotsWrap && c1Items.length > 0) {
            slidesStack.innerHTML = c1Items.map((it, idx) =>
                `<img class="rc-c1-item-slide${idx === 0 ? ' is-active' : ''}" data-c1-idx="${idx}" src="${it.sprite}" alt="${it.aria}" loading="eager" decoding="async" draggable="false" />`
            ).join('');
            reflStack.innerHTML = c1Items.map((it, idx) =>
                `<img class="rc-c1-refl-slide${idx === 0 ? ' is-active' : ''}" data-c1-idx="${idx}" src="${it.sprite}" alt="" draggable="false" />`
            ).join('');
            dotsWrap.innerHTML = c1Items.map((it, idx) =>
                `<button type="button" class="rc-c1-phase-dot${idx === 0 ? ' is-active' : ''}" data-c1-dot="${idx}" aria-label="${it.aria}" aria-selected="${idx === 0 ? 'true' : 'false'}"></button>`
            ).join('');
        }

        const c1Slides = Array.from(c1Showcase.querySelectorAll('.rc-c1-item-slide'));
        const c1Refls = Array.from(c1Showcase.querySelectorAll('.rc-c1-refl-slide'));
        const c1Dots = Array.from(c1Showcase.querySelectorAll('.rc-c1-phase-dot'));

        let c1Idx = 0;
        let c1HoverPaused = false;
        let c1AutoTimer = null;
        let c1CleanupTimer = null;
        let c1PulseTimer = null;
        let c1PlaqueTimer = null;
        let emberBurstEnergy = 0;

        function phaseCenterpieceTo(nextRawIdx) {
            if (c1Items.length < 2) return;
            const targetIdx = ((nextRawIdx % c1Items.length) + c1Items.length) % c1Items.length;
            if (targetIdx === c1Idx) return;

            const prevIdx = c1Idx;
            c1Idx = targetIdx;
            const nextItem = c1Items[targetIdx];

            c1Slides.forEach((sl, idx) => {
                if (idx !== targetIdx && idx !== prevIdx) {
                    sl.classList.remove('is-active', 'is-phasing-out');
                }
            });
            c1Refls.forEach((rf, idx) => {
                if (idx !== targetIdx && idx !== prevIdx) {
                    rf.classList.remove('is-active', 'is-phasing-out');
                }
            });

            if (c1Slides[prevIdx]) {
                c1Slides[prevIdx].classList.remove('is-active');
                c1Slides[prevIdx].classList.add('is-phasing-out');
            }
            if (c1Refls[prevIdx]) {
                c1Refls[prevIdx].classList.remove('is-active');
                c1Refls[prevIdx].classList.add('is-phasing-out');
            }

            if (c1CleanupTimer) clearTimeout(c1CleanupTimer);
            c1CleanupTimer = setTimeout(() => {
                if (c1Slides[prevIdx]) c1Slides[prevIdx].classList.remove('is-phasing-out');
                if (c1Refls[prevIdx]) c1Refls[prevIdx].classList.remove('is-phasing-out');
            }, 950);

            if (c1Slides[targetIdx]) {
                c1Slides[targetIdx].classList.remove('is-phasing-out');
                c1Slides[targetIdx].classList.add('is-active');
            }
            if (c1Refls[targetIdx]) {
                c1Refls[targetIdx].classList.remove('is-phasing-out');
                c1Refls[targetIdx].classList.add('is-active');
            }

            // Warm molten-gold stand & aura pulse + golden bokeh surge
            c1Showcase.classList.add('is-pulsing-gold');
            emberBurstEnergy = 1.0;
            if (c1PulseTimer) clearTimeout(c1PulseTimer);
            c1PulseTimer = setTimeout(() => {
                c1Showcase.classList.remove('is-pulsing-gold');
            }, 760);

            // Update store deep-links & plaque readout
            [itemLink, pedLink, plaqueLink].forEach((lnk) => {
                if (lnk) lnk.setAttribute('href', nextItem.href);
            });
            if (itemLink) {
                itemLink.setAttribute('aria-label', `Shop ${nextItem.aria}`);
                itemLink.setAttribute('title', nextItem.aria);
            }

            if (plaqueText) {
                const sameLabel = plaqueText.textContent === nextItem.plaque;
                if (!sameLabel) {
                    plaqueText.classList.add('is-phasing-plaque');
                    if (c1PlaqueTimer) clearTimeout(c1PlaqueTimer);
                    c1PlaqueTimer = setTimeout(() => {
                        plaqueText.textContent = nextItem.plaque;
                        plaqueText.classList.remove('is-phasing-plaque');
                    }, 250);
                }
            }

            c1Dots.forEach((dot, idx) => {
                const active = idx === targetIdx;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-selected', active ? 'true' : 'false');
            });
        }

        function startCenterpieceAutoCycle() {
            if (c1AutoTimer) clearInterval(c1AutoTimer);
            c1AutoTimer = setInterval(() => {
                if (document.hidden || c1HoverPaused) return;
                phaseCenterpieceTo(c1Idx + 1);
            }, 5200);
        }

        c1Dots.forEach((dot, idx) => {
            dot.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                phaseCenterpieceTo(idx);
                startCenterpieceAutoCycle();
            });
        });

        [itemLink, document.getElementById('rc-c1-glass-plaque')].forEach((el) => {
            if (!el) return;
            el.addEventListener('mouseenter', () => { c1HoverPaused = true; });
            el.addEventListener('mouseleave', () => { c1HoverPaused = false; });
        });

        startCenterpieceAutoCycle();

        // 24K Golden Bokeh & Rising Ember Particles (Concept #1 Volumetric Glow)
        if (emberCanvas && emberCanvas.getContext) {
            const ctx = emberCanvas.getContext('2d');
            const W = emberCanvas.width;
            const H = emberCanvas.height;
            const particles = Array.from({ length: 28 }, (_, i) => ({
                x: W * (0.20 + Math.random() * 0.60),
                y: H * (0.15 + Math.random() * 0.75),
                r: i % 5 === 0 ? (4.5 + Math.random() * 5.0) : (1.4 + Math.random() * 2.8),
                vy: -(0.18 + Math.random() * 0.34),
                vx: (Math.random() - 0.5) * 0.16,
                phase: Math.random() * Math.PI * 2,
                speed: 0.018 + Math.random() * 0.024,
                soft: i % 5 === 0
            }));

            function tickEmbers() {
                if (!document.hidden) {
                    ctx.clearRect(0, 0, W, H);
                    emberBurstEnergy *= 0.965;
                    const boost = 1 + emberBurstEnergy * 0.85;

                    for (let i = 0; i < particles.length; i++) {
                        const p = particles[i];
                        p.phase += p.speed;
                        p.y += p.vy * boost;
                        p.x += p.vx + Math.sin(p.phase) * 0.12;

                        if (p.y < H * 0.08) {
                            p.y = H * (0.78 + Math.random() * 0.16);
                            p.x = W * (0.22 + Math.random() * 0.56);
                        }

                        const edgeFadeY = Math.min(1, Math.max(0, (p.y - H * 0.08) / (H * 0.22))) *
                                          Math.min(1, Math.max(0, (H * 0.96 - p.y) / (H * 0.20)));
                        const twinkle = 0.45 + 0.55 * Math.sin(p.phase);
                        const alpha = Math.min(0.88, (p.soft ? 0.26 : 0.56) * twinkle * edgeFadeY * boost);

                        if (alpha > 0.02) {
                            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (p.soft ? 2.1 : 1.5));
                            grad.addColorStop(0, `rgba(255, 242, 195, ${alpha})`);
                            grad.addColorStop(0.45, `rgba(255, 182, 62, ${(alpha * 0.65).toFixed(3)})`);
                            grad.addColorStop(1, 'rgba(255, 130, 15, 0)');
                            ctx.fillStyle = grad;
                            ctx.beginPath();
                            ctx.arc(p.x, p.y, p.r * (p.soft ? 2.1 : 1.5), 0, Math.PI * 2);
                            ctx.fill();
                        }
                    }
                }
                requestAnimationFrame(tickEmbers);
            }
            requestAnimationFrame(tickEmbers);
        }
    }

    const studioDeck = document.getElementById('rc-hero-studio-marquee');
    const studioModal = document.getElementById('rc-web-studio-modal');
    const studioClose = document.getElementById('rc-web-studio-close-btn');
    const studioForm = document.getElementById('rc-web-studio-quote-form');
    const studioSelect = document.getElementById('rc-studio-service');
    const studioConfirm = document.getElementById('rc-studio-confirm-msg');

    function openStudioModal(preselectedService) {
        if (!studioModal) return;
        if (preselectedService && studioSelect) {
            studioSelect.value = preselectedService;
        }
        studioModal.classList.add('active');
        studioModal.setAttribute('aria-hidden', 'false');
    }

    function closeStudioModal() {
        if (!studioModal) return;
        studioModal.classList.remove('active');
        studioModal.setAttribute('aria-hidden', 'true');
    }

    if (studioDeck && !studioDeck.dataset.rcStudioWired) {
        studioDeck.dataset.rcStudioWired = '1';
        const hitButtons = studioDeck.querySelectorAll('[data-service]');
        hitButtons.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openStudioModal(btn.getAttribute('data-service') || 'Full Custom Project');
            });
        });
        studioDeck.addEventListener('click', () => openStudioModal('Full Custom Project'));

        // One-by-One Hologram Phaser inside "WE BUILD & CREATE"
        const holoSlides = Array.from(studioDeck.querySelectorAll('.rc-f14-holo-slide'));
        const holoDots = Array.from(studioDeck.querySelectorAll('.rc-f14-holo-dot'));
        const activeHoloBtn = document.getElementById('rc-f14-active-holo-btn');
        const cyclerTitle = document.getElementById('rc-f14-cycler-title');
        const cyclerSub = document.getElementById('rc-f14-cycler-sub');
        const cyclerReadout = document.getElementById('rc-f14-holo-readout');
        const heroEmitter = document.getElementById('rc-f14-hero-emitter');

        if (holoSlides.length > 1) {
            let currentHoloIdx = 0;
            let holoPhaseTimer = null;
            let readoutSwapTimer = null;
            let phaseOutCleanupTimer = null;

            function phaseToHologram(nextIdx) {
                const targetIdx = ((nextIdx % holoSlides.length) + holoSlides.length) % holoSlides.length;
                if (targetIdx === currentHoloIdx) return;
                const prevSlide = holoSlides[currentHoloIdx];
                const nextSlide = holoSlides[targetIdx];
                currentHoloIdx = targetIdx;

                holoSlides.forEach((sl, idx) => {
                    if (idx !== targetIdx && sl !== prevSlide) {
                        sl.classList.remove('is-active', 'is-phasing-out');
                    }
                });

                if (prevSlide) {
                    prevSlide.classList.remove('is-active');
                    prevSlide.classList.add('is-phasing-out');
                }
                if (phaseOutCleanupTimer) clearTimeout(phaseOutCleanupTimer);
                phaseOutCleanupTimer = setTimeout(() => {
                    if (prevSlide) prevSlide.classList.remove('is-phasing-out');
                }, 780);

                nextSlide.classList.remove('is-phasing-out');
                nextSlide.classList.add('is-active');

                // Pulse emitter ring & phase text readout in sync
                if (heroEmitter) {
                    heroEmitter.classList.remove('is-pulsing');
                    void heroEmitter.offsetWidth;
                    heroEmitter.classList.add('is-pulsing');
                }

                const newLabel = nextSlide.getAttribute('data-label') || '';
                const newSub = nextSlide.getAttribute('data-sub') || '';
                const newService = nextSlide.getAttribute('data-service') || 'Full Custom Project';

                if (activeHoloBtn) {
                    activeHoloBtn.setAttribute('data-service', newService);
                    activeHoloBtn.setAttribute('aria-label', `${newLabel} — Start a Project`);
                }

                if (cyclerReadout) {
                    cyclerReadout.classList.add('is-phasing-text');
                    if (readoutSwapTimer) clearTimeout(readoutSwapTimer);
                    readoutSwapTimer = setTimeout(() => {
                        if (cyclerTitle) cyclerTitle.textContent = newLabel;
                        if (cyclerSub) cyclerSub.textContent = newSub;
                        cyclerReadout.classList.remove('is-phasing-text');
                    }, 240);
                }

                holoDots.forEach((dot, idx) => {
                    const active = idx === targetIdx;
                    dot.classList.toggle('is-active', active);
                    dot.setAttribute('aria-selected', active ? 'true' : 'false');
                });
            }

            function startHoloAutoCycle() {
                if (holoPhaseTimer) clearInterval(holoPhaseTimer);
                holoPhaseTimer = setInterval(() => {
                    if (document.hidden) return;
                    phaseToHologram(currentHoloIdx + 1);
                }, 2900);
            }

            holoDots.forEach((dot, idx) => {
                dot.addEventListener('click', (e) => {
                    e.stopPropagation();
                    phaseToHologram(idx);
                    startHoloAutoCycle();
                });
            });

            startHoloAutoCycle();
        }
    }
    if (studioClose && !studioClose.dataset.rcStudioWired) {
        studioClose.dataset.rcStudioWired = '1';
        studioClose.addEventListener('click', closeStudioModal);
    }
    if (studioModal && !studioModal.dataset.rcStudioWired) {
        studioModal.dataset.rcStudioWired = '1';
        studioModal.addEventListener('click', (e) => {
            if (e.target === studioModal) closeStudioModal();
        });
    }
    if (studioForm && !studioForm.dataset.rcStudioWired) {
        studioForm.dataset.rcStudioWired = '1';
        studioForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameVal = (document.getElementById('rc-studio-name')?.value || '').trim();
            const contactVal = (document.getElementById('rc-studio-contact')?.value || '').trim();
            const serviceVal = studioSelect?.value || 'Full Custom Project';
            const notesVal = (document.getElementById('rc-studio-notes')?.value || '').trim();
            if (studioConfirm) {
                studioConfirm.textContent = 'Dispatching your project request & sending official confirmation from JosephCole@retrocanopy.com...';
            }
            let reqId = 'RC-PROJ-' + String(Date.now()).slice(-6);
            if (typeof window.dispatchStudioProjectRequest === 'function') {
                const entry = await window.dispatchStudioProjectRequest({
                    name: nameVal,
                    contact: contactVal,
                    service: serviceVal,
                    notes: notesVal
                });
                if (entry && entry.requestId) reqId = entry.requestId;
            }
            if (studioConfirm) {
                studioConfirm.textContent = `✓ Inquiry received for ${serviceVal} (Ticket #${reqId})! Sent to Owner's Hub & Founder's Phone.`;
            }
            studioForm.reset();
            closeStudioModal();
            if (typeof window.showRetroCanopyTicketCongrats === 'function') {
                window.showRetroCanopyTicketCongrats({
                    isOrder: false,
                    ticketId: reqId,
                    customerName: nameVal,
                    contact: contactVal,
                    service: serviceVal
                });
            }
        });
    }

    const track = document.getElementById('rc-shop-scroll-track');
    const viewport = document.getElementById('rc-shop-scroll-viewport');
    const gamesTrack = document.getElementById('rc-games-scroll-track');
    if (!track || !viewport) return;

    const shopCatalog = [
        // Curated Black Edition Capsule (Concepts #01, #12, #18, #19)
        { styleClass: 'rc-game-style-arc05', title: 'Black Hoodie #01 — Sovereign Sanctuary ($50)', titleTop: 'BLACK EDITION #01', titleMain: 'SOVEREIGN HOODIE ($50)', winOnly: false, img: 'assets/merch/store_1994/hoodie_01_black_back.webp?v=247', href: 'hoodie_preview.html?set=1&filter=hoodies&side=back' },
        { styleClass: 'rc-game-style-arc09', title: 'Black Snapback Hat #01 ($36)', titleTop: 'BLACK EDITION #01', titleMain: 'SOVEREIGN HAT ($36)', winOnly: false, img: 'assets/merch/store_1994/hat_01_black.webp?v=247', href: 'hat_preview.html?set=1&filter=hats' },
        { styleClass: 'rc-game-style-arc01', title: 'Black Hoodie #12 — Royal Diamond 19|94 ($50)', titleTop: 'BLACK EDITION #12', titleMain: 'ROYAL 19|94 HOODIE ($50)', winOnly: false, img: 'assets/merch/store_1994/hoodie_12_black_back.webp?v=247', href: 'hoodie_preview.html?set=12&filter=hoodies&side=back' },
        { styleClass: 'rc-game-style-arc09', title: 'Black Snapback Hat #12 ($36)', titleTop: 'BLACK EDITION #12', titleMain: 'ROYAL 19|94 HAT ($36)', winOnly: false, img: 'assets/merch/store_1994/hat_12_black.webp?v=247', href: 'hat_preview.html?set=12&filter=hats' },
        { styleClass: 'rc-game-style-arc05', title: 'Black Tee #18 — Worldwide Orbital ($30)', titleTop: 'BLACK EDITION #18', titleMain: 'ORBITAL TEE ($30)', winOnly: false, img: 'assets/merch/store_1994/shirt_18_black_back.webp?v=247', href: 'hoodie_preview.html?set=18&filter=shirts&side=back' },
        { styleClass: 'rc-game-style-arc09', title: 'Black Snapback Hat #18 — Worldwide Orbital ($36)', titleTop: 'BLACK EDITION #18', titleMain: 'ORBITAL HAT ($36)', winOnly: false, img: 'assets/merch/store_1994/hat_18_black.webp?v=247', href: 'hat_preview.html?set=18&filter=hats' },
        { styleClass: 'rc-game-style-arc01', title: 'Black Hoodie #19 — Architectural 1994 ($50)', titleTop: 'BLACK EDITION #19', titleMain: 'ARCHITECTURAL HOODIE ($50)', winOnly: false, img: 'assets/merch/store_1994/hoodie_19_black_back.webp?v=247', href: 'hoodie_preview.html?set=19&filter=hoodies&side=back' },
        { styleClass: 'rc-game-style-arc09', title: 'Black Snapback Hat #19 ($36)', titleTop: 'BLACK EDITION #19', titleMain: 'ARCHITECTURAL HAT ($36)', winOnly: false, img: 'assets/merch/store_1994/hat_19_black.webp?v=247', href: 'hat_preview.html?set=19&filter=hats' }
    ];

    function toCarouselThumb(rawUrl) {
        const clean = String(rawUrl || '').split('?')[0];
        const base = clean.split('/').pop().replace(/\.(png|jpg|jpeg)$/i, '');
        return base ? `assets/thumbs/${base}.webp?v=2` : rawUrl;
    }

    // Duplicate items 2x for a seamless infinite scrolling marquee loop
    const compactShop = shopCatalog.slice(0, 18);
    const loopItems = compactShop.concat(compactShop);
    track.innerHTML = loopItems.map((item) => {
        const thumbSrc = toCarouselThumb(item.img);
        return `
        <a class="rc-shop-scroll-card rc-merch-scroll-card ${item.styleClass}${item.winOnly ? ' is-win-only' : ''}" href="${item.href}" draggable="false" aria-label="${item.title}">
            <div class="rc-shop-scroll-img-wrap">
                <img class="rc-shop-scroll-img" src="${thumbSrc}" data-fb="${item.img}" alt="" loading="eager" decoding="async" draggable="false" onerror="if(this.dataset.fb&&this.src.indexOf(this.dataset.fb)===-1){this.src=this.dataset.fb;}" />
            </div>
        </a>
    `;
    }).join('');

    // Bottom Row: Retrocanopy Arcade Games (scrolling in the opposite direction: left-to-right)
    if (gamesTrack) {
        const gamesViewport = document.getElementById('rc-games-scroll-viewport');
        if (gamesViewport) {
            gamesViewport.style.justifyContent = 'flex-start';
            gamesViewport.style.paddingLeft = 'clamp(28px, 4.5vw, 68px)';
            gamesViewport.style.paddingRight = 'clamp(28px, 4.5vw, 68px)';
            gamesViewport.style.maskImage = 'none';
            gamesViewport.style.webkitMaskImage = 'none';
            gamesViewport.style.cursor = 'default';
        }
        gamesTrack.style.transform = 'none';
        gamesTrack.style.willChange = 'auto';
        gamesTrack.style.width = '100%';
        gamesTrack.style.justifyContent = 'flex-start';

        const game = {
            code: 'BOT-PIT',
            styleClass: 'rc-game-style-arc02',
            title: 'Apex Wreckers: 3D Battle Cars',
            titleTop: '3D BATTLE CARS',
            titleMain: 'APEX WRECKERS',
            img: 'assets/concept_gallery/battlebots_topdown_3d/shibuya_bot_pit_thumbnail.jpg?v=icon12',
            href: 'shibuya_bot_pit.html'
        };
        gamesTrack.innerHTML = `
            <a class="rc-shop-scroll-card rc-game-scroll-card ${game.styleClass} is-active-game" href="${game.href}" onclick="window.__openBotPitAppOverlay(event)" draggable="false" aria-label="${game.title}">
                <div class="rc-shop-scroll-img-wrap rc-game-scroll-img-wrap">
                    <img class="rc-shop-scroll-img rc-game-scroll-img" src="${game.img}" data-fb="${game.img}" alt="" loading="eager" decoding="async" draggable="false" />
                </div>
                <div class="rc-game-name-plaque">
                    <div class="rc-game-unique-title">
                        <div class="rc-game-title-line rc-game-line-top">
                            <span class="rc-game-stroke-layer" aria-hidden="true">${game.titleTop}</span>
                            <span class="rc-game-fill-layer rc-game-title-top">${game.titleTop}</span>
                        </div>
                        <div class="rc-game-title-line rc-game-line-main">
                            <span class="rc-game-stroke-layer" aria-hidden="true">${game.titleMain}</span>
                            <span class="rc-game-fill-layer rc-game-title-main">${game.titleMain}</span>
                        </div>
                    </div>
                </div>
            </a>
        `;
    }

    let offsetPx = 0;
    let gamesPosPx = 0;
    let shopDragActive = false;
    let gamesDragActive = false;
    let shopMomentumVel = 0;
    let gamesMomentumVel = 0;
    let lastTime = performance.now();

    function wrapInfiniteOffset(val, halfW) {
        if (halfW <= 0) return 0;
        return ((val % halfW) + halfW) % halfW;
    }

    function bindCarouselSwipe(viewportEl, isGamesRow) {
        if (!viewportEl) return;
        let startX = 0;
        let startY = 0;
        let lastX = 0;
        let lastMoveTs = 0;
        let activePointer = false;
        let isHorizontalSwipe = null;
        let totalMovedPx = 0;
        let instVelPxPerSec = 0;

        function onStart(clientX, clientY) {
            activePointer = true;
            isHorizontalSwipe = null;
            startX = clientX;
            startY = clientY;
            lastX = clientX;
            lastMoveTs = performance.now();
            totalMovedPx = 0;
            instVelPxPerSec = 0;
            if (isGamesRow) {
                gamesDragActive = true;
                gamesMomentumVel = 0;
            } else {
                shopDragActive = true;
                shopMomentumVel = 0;
            }
            viewportEl.classList.add('is-dragging');
        }

        function onMove(clientX, clientY, evt) {
            if (!activePointer) return;
            const dxTotal = clientX - startX;
            const dyTotal = clientY - startY;

            if (isHorizontalSwipe === null && (Math.abs(dxTotal) > 5 || Math.abs(dyTotal) > 5)) {
                isHorizontalSwipe = Math.abs(dxTotal) >= Math.abs(dyTotal) * 0.85;
                if (!isHorizontalSwipe) {
                    onEnd();
                    return;
                }
            }

            if (isHorizontalSwipe && evt && evt.cancelable) {
                evt.preventDefault();
            }

            const now = performance.now();
            const dtMs = Math.max(4, now - lastMoveTs);
            const stepDx = clientX - lastX;
            lastX = clientX;
            lastMoveTs = now;
            totalMovedPx += Math.abs(stepDx);

            const currentVel = (-stepDx / dtMs) * 1000;
            instVelPxPerSec = instVelPxPerSec * 0.35 + currentVel * 0.65;

            if (isGamesRow && gamesTrack) {
                const gamesHalfWidth = gamesTrack.scrollWidth / 2;
                gamesPosPx = wrapInfiniteOffset(gamesPosPx - stepDx, gamesHalfWidth);
                gamesTrack.style.transform = `translate3d(${-gamesPosPx}px, 0, 0)`;
            } else {
                const halfWidth = track.scrollWidth / 2;
                offsetPx = wrapInfiniteOffset(offsetPx - stepDx, halfWidth);
                track.style.transform = `translate3d(${-offsetPx}px, 0, 0)`;
            }
        }

        function onEnd() {
            if (!activePointer) return;
            activePointer = false;
            viewportEl.classList.remove('is-dragging');
            const clampedVel = Math.max(-2200, Math.min(2200, instVelPxPerSec));
            if (isGamesRow) {
                gamesDragActive = false;
                if (Math.abs(clampedVel) > 40) gamesMomentumVel = clampedVel;
            } else {
                shopDragActive = false;
                if (Math.abs(clampedVel) > 40) shopMomentumVel = clampedVel;
            }
        }

        viewportEl.addEventListener('touchstart', (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            onStart(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });

        viewportEl.addEventListener('touchmove', (e) => {
            if (!e.touches || e.touches.length !== 1) return;
            onMove(e.touches[0].clientX, e.touches[0].clientY, e);
        }, { passive: false });

        viewportEl.addEventListener('touchend', onEnd, { passive: true });
        viewportEl.addEventListener('touchcancel', onEnd, { passive: true });

        viewportEl.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            onStart(e.clientX, e.clientY);
        });
        window.addEventListener('mousemove', (e) => {
            if (!activePointer) return;
            onMove(e.clientX, e.clientY, e);
        });
        window.addEventListener('mouseup', () => {
            if (activePointer) onEnd();
        });

        // Prevent accidental navigation when finishing a swipe drag
        viewportEl.addEventListener('click', (e) => {
            if (totalMovedPx > 9) {
                e.preventDefault();
                e.stopPropagation();
                totalMovedPx = 0;
            }
        }, true);
    }

    bindCarouselSwipe(document.getElementById('rc-shop-scroll-viewport'), false);

    function tickScroller(now) {
        const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const speedPxPerSec = window.innerWidth <= 920 ? 42 : 52;

        // Top Row: Shop items scrolling right-to-left (-offsetPx) + touch swipe & momentum
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0 && !shopDragActive) {
            if (Math.abs(shopMomentumVel) > 8) {
                offsetPx = wrapInfiniteOffset(offsetPx + shopMomentumVel * dt, halfWidth);
                shopMomentumVel *= Math.pow(0.04, dt);
            } else {
                shopMomentumVel = 0;
                offsetPx = wrapInfiniteOffset(offsetPx + speedPxPerSec * dt, halfWidth);
            }
            track.style.transform = `translate3d(${-offsetPx}px, 0, 0)`;
        }

        // Middle Row: Static single BattleBots game positioned on the left (not a carousel)

        requestAnimationFrame(tickScroller);
    }

    requestAnimationFrame(tickScroller);

}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initGamerIntro();
        initHomeShopScroller();
        initSubpageLofiMusic();
    });
} else {
    initGamerIntro();
    initHomeShopScroller();
    initSubpageLofiMusic();
}


/* =========================================================================
   APEX WRECKERS — APP DOWNLOAD & INSTANT LAUNCH OVERLAY MODAL
   ========================================================================= */
(function() {
  if (window.__openBotPitAppOverlay) return;

  // Ensure non-game pages (index, shop, admin, email file links) are NEVER hijacked by the Bot Pit PWA scope
  if ('serviceWorker' in navigator && !window.location.pathname.includes('shibuya_bot_pit')) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => {
        if (r && r.active && String(r.active.scriptURL).includes('botpit_sw')) {
          r.unregister().catch(() => {});
        }
      });
    }).catch(() => {});
  }

  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function ensureBotPitOverlayInjected() {
    if (document.getElementById('rcBotPitAppOverlay')) return;

    const style = document.createElement('style');
    style.textContent = `
      .rc-botpit-app-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: radial-gradient(circle at 50% 25%, rgba(15, 23, 42, 0.86) 0%, rgba(4, 6, 12, 0.96) 100%);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: 'Rajdhani', system-ui, -apple-system, sans-serif;
        color: #f8fafc;
      }
      .rc-botpit-app-backdrop.active {
        display: flex;
        animation: rcBotPitFadeIn 0.2s ease-out;
      }
      @keyframes rcBotPitFadeIn {
        from { opacity: 0; transform: scale(0.96); }
        to   { opacity: 1; transform: scale(1); }
      }
      .rc-botpit-app-card {
        width: 100%;
        max-width: 540px;
        background: linear-gradient(180deg, #161f33 0%, #0a0e18 100%);
        border: 1.5px solid rgba(251, 191, 36, 0.55);
        border-radius: 24px;
        overflow: hidden;
        box-shadow:
          inset 0 1px 2px rgba(255, 255, 255, 0.25),
          0 32px 90px rgba(0, 0, 0, 0.96),
          0 0 42px rgba(251, 191, 36, 0.22);
        position: relative;
      }
      .rc-botpit-hero-banner {
        position: relative;
        width: 100%;
        height: 215px;
        background: url('assets/concept_gallery/battlebots_topdown_3d/shibuya_bot_pit_thumbnail.jpg?v=icon12') center/cover no-repeat;
        border-bottom: 2px solid rgba(251, 191, 36, 0.45);
      }
      .rc-botpit-hero-banner::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(7, 10, 18, 0.15) 0%, rgba(10, 14, 24, 0.94) 100%);
      }
      .rc-botpit-close-btn {
        position: absolute;
        top: 12px;
        right: 12px;
        z-index: 4;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(9, 13, 22, 0.78);
        color: #ffffff;
        font-size: 1rem;
        font-weight: 900;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.14s ease;
      }
      .rc-botpit-close-btn:hover {
        background: #e11d48;
        border-color: #fb7185;
        transform: scale(1.06);
      }
      .rc-botpit-live-pill {
        position: absolute;
        top: 12px;
        left: 12px;
        z-index: 4;
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid rgba(52, 211, 153, 0.55);
        color: #34d399;
        font-family: 'Orbitron', sans-serif;
        font-size: 0.60rem;
        font-weight: 900;
        padding: 4px 11px;
        border-radius: 999px;
        letter-spacing: 0.8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.8);
      }
      .rc-botpit-app-body {
        padding: 0 24px 22px;
        position: relative;
        z-index: 3;
      }
      .rc-botpit-icon-header {
        display: flex;
        align-items: flex-end;
        gap: 16px;
        margin-top: -46px;
        margin-bottom: 14px;
      }
      .rc-botpit-app-icon {
        width: 92px;
        height: 92px;
        border-radius: 22px;
        border: 2.5px solid #fbbf24;
        box-shadow:
          0 14px 32px rgba(0, 0, 0, 0.95),
          0 0 24px rgba(251, 191, 36, 0.42);
        object-fit: cover;
        background: #07080c;
        flex-shrink: 0;
      }
      .rc-botpit-title-col {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding-bottom: 2px;
      }
      .rc-botpit-studio-tag {
        font-family: 'Orbitron', sans-serif;
        font-size: 0.58rem;
        font-weight: 800;
        color: #fbbf24;
        letter-spacing: 1px;
      }
      .rc-botpit-title-col h2 {
        font-family: 'Orbitron', sans-serif;
        font-size: 1.38rem;
        font-weight: 900;
        color: #ffffff;
        letter-spacing: 1px;
        margin: 0;
        line-height: 1.1;
      }
      .rc-botpit-sub {
        font-size: 0.84rem;
        color: #94a3b8;
        font-weight: 600;
      }
      .rc-botpit-specs-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        background: rgba(9, 13, 22, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        padding: 9px 8px;
        margin-bottom: 14px;
        text-align: center;
      }
      .rc-spec-box {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .rc-spec-lbl {
        font-family: 'Orbitron', sans-serif;
        font-size: 0.48rem;
        font-weight: 800;
        color: #64748b;
        letter-spacing: 0.5px;
      }
      .rc-spec-val {
        font-family: 'Orbitron', sans-serif;
        font-size: 0.72rem;
        font-weight: 900;
        color: #f8fafc;
      }
      .rc-botpit-desc {
        font-size: 0.88rem;
        line-height: 1.38;
        color: #cbd5e1;
        margin-bottom: 16px;
        font-weight: 600;
      }
      .rc-botpit-cta-stack {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .rc-btn-download-app {
        width: 100%;
        padding: 14px 18px;
        border-radius: 14px;
        border: none;
        background: linear-gradient(180deg, #fbbf24 0%, #d97706 100%);
        color: #090612;
        font-family: 'Orbitron', sans-serif;
        font-size: 0.88rem;
        font-weight: 900;
        letter-spacing: 1px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-shadow:
          inset 0 2px 2px rgba(255, 255, 255, 0.6),
          0 10px 26px rgba(217, 119, 6, 0.45);
        transition: transform 0.14s ease, filter 0.14s ease;
      }
      .rc-btn-download-app:hover {
        transform: translateY(-2px);
        filter: brightness(1.08);
      }
      .rc-btn-play-browser {
        width: 100%;
        padding: 13px 18px;
        border-radius: 14px;
        border: 1.5px solid rgba(56, 189, 248, 0.55);
        background: linear-gradient(180deg, rgba(14, 165, 233, 0.25) 0%, rgba(15, 23, 42, 0.92) 100%);
        color: #38bdf8;
        font-family: 'Orbitron', sans-serif;
        font-size: 0.80rem;
        font-weight: 900;
        letter-spacing: 1px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: all 0.14s ease;
      }
      .rc-btn-play-browser:hover {
        background: linear-gradient(180deg, #38bdf8 0%, #0284c7 100%);
        color: #041019;
        transform: translateY(-1px);
      }
      .rc-install-status-box {
        display: none;
        margin-top: 10px;
        padding: 10px 13px;
        border-radius: 12px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.45);
        color: #a7f3d0;
        font-size: 0.78rem;
        font-weight: 600;
        line-height: 1.35;
        text-align: center;
      }
      .rc-install-status-box.visible {
        display: block;
      }
      @media (max-width: 540px) {
        .rc-botpit-hero-banner { height: 165px; }
        .rc-botpit-app-body { padding: 0 16px 18px; }
        .rc-botpit-app-icon { width: 76px; height: 76px; border-radius: 18px; }
        .rc-botpit-title-col h2 { font-size: 1.12rem; }
        .rc-btn-download-app { font-size: 0.76rem; padding: 12px 14px; }
        .rc-btn-play-browser { font-size: 0.72rem; padding: 11px 14px; }
      }
    `;
    document.head.appendChild(style);

    const modal = document.createElement('div');
    modal.id = 'rcBotPitAppOverlay';
    modal.className = 'rc-botpit-app-backdrop';
    modal.onclick = (ev) => {
      if (ev.target === modal) window.__closeBotPitAppOverlay();
    };

    modal.innerHTML = `
      <div class="rc-botpit-app-card" role="dialog" aria-modal="true" aria-label="Download Apex Wreckers App">
        <div class="rc-botpit-hero-banner">
          <span class="rc-botpit-live-pill">🟢OFFICIAL RETROCANOPY APP</span>
          <button type="button" class="rc-botpit-close-btn" onclick="window.__closeBotPitAppOverlay()" title="Close">✕</button>
        </div>
        <div class="rc-botpit-app-body">
          <div class="rc-botpit-icon-header">
            <img src="assets/concept_gallery/battlebots_topdown_3d/shibuya_bot_pit_app_icon.jpg?v=icon12" alt="Apex Wreckers App Icon" class="rc-botpit-app-icon" />
            <div class="rc-botpit-title-col">
              <span class="rc-botpit-studio-tag">RETROCANOPY ARENA LABS</span>
              <h2>APEX WRECKERS</h2>
              <span class="rc-botpit-sub">Custom War Rigs & Live PvP · 3D Battle Cars</span>
            </div>
          </div>

          <div class="rc-botpit-specs-grid">
            <div class="rc-spec-box">
              <span class="rc-spec-lbl">RATING</span>
              <span class="rc-spec-val" style="color:#fbbf24;">★ 4.9</span>
            </div>
            <div class="rc-spec-box">
              <span class="rc-spec-lbl">FORMAT</span>
              <span class="rc-spec-val" style="color:#38bdf8;">3x3:00 RD</span>
            </div>
            <div class="rc-spec-box">
              <span class="rc-spec-lbl">MODE</span>
              <span class="rc-spec-val" style="color:#34d399;">LIVE PVP</span>
            </div>
            <div class="rc-spec-box">
              <span class="rc-spec-lbl">PLATFORM</span>
              <span class="rc-spec-val">iOS/AND/PC</span>
            </div>
          </div>

          <p class="rc-botpit-desc">
            Install the <strong>Apex Wreckers App</strong> to your device for full-screen 60fps 3D BattleBox combat, instant Pilot Cloud Saves, Live Spectating, and Pit Chat—or jump straight into the arena in your browser!
          </p>

          <div class="rc-botpit-cta-stack">
            <button type="button" class="rc-btn-download-app" onclick="window.__triggerBotPitAppDownload()">
              <span>📲 DOWNLOAD &amp; INSTALL APP</span>
              <span style="font-size:0.66rem;background:rgba(0,0,0,0.22);padding:2px 8px;border-radius:999px;">FREE · 2.4 MB</span>
            </button>
            <button type="button" class="rc-btn-play-browser" onclick="window.__launchBotPitInBrowser()">
              <span>🕹️ PLAY INSTANTLY IN BROWSER</span>
              <span>→</span>
            </button>
          </div>

          <div class="rc-install-status-box" id="rcBotPitInstallStatusBox"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  window.__openBotPitAppOverlay = function(ev) {
    if (ev && typeof ev.preventDefault === 'function') {
      ev.preventDefault();
      ev.stopPropagation();
    }
    ensureBotPitOverlayInjected();
    const el = document.getElementById('rcBotPitAppOverlay');
    const statusBox = document.getElementById('rcBotPitInstallStatusBox');
    if (statusBox) statusBox.classList.remove('visible');
    if (el) el.classList.add('active');
  };

  window.__closeBotPitAppOverlay = function() {
    const el = document.getElementById('rcBotPitAppOverlay');
    if (el) el.classList.remove('active');
  };

  window.__launchBotPitInBrowser = function() {
    window.__closeBotPitAppOverlay();
    const curPath = (window.location.pathname || '').toLowerCase();
    if (!curPath.includes('shibuya_bot_pit')) {
      window.location.href = 'shibuya_bot_pit.html';
    }
  };

  window.__triggerBotPitAppDownload = async function(customStatusBoxId) {
    const statusBox = document.getElementById(customStatusBoxId || 'rcAppsHubInstallStatus') || document.getElementById('rcBotPitInstallStatusBox');
    const playStoreUrl = 'https://play.google.com/store/apps/details?id=com.retrocanopy.apexwreckers';

    // 0. Android visitors go straight to the live Google Play Store listing!
    if (/Android/i.test(navigator.userAgent || '')) {
      if (statusBox) {
        statusBox.innerHTML = '✅ <strong>OPENING GOOGLE PLAY STORE...</strong> <a href="' + playStoreUrl + '" target="_blank" rel="noopener" style="color:#fde047;text-decoration:underline;">Get Apex Wreckers on Google Play</a>';
        statusBox.classList.add('visible');
      }
      window.open(playStoreUrl, '_blank', 'noopener') || (window.location.href = playStoreUrl);
      return;
    }

    const activeRcUser = (localStorage.getItem('rc_current_user_v1') || localStorage.getItem('rc_current_user_v2') || localStorage.getItem('rc_botpit_active_user_v1') || '').trim();
    const activeRcEmail = (localStorage.getItem('rc_current_admin_email_v1') || '').trim();
    const qParams = new URLSearchParams({ stripe: '1' });
    if (activeRcUser) qParams.set('rc_user', activeRcUser);
    if (activeRcEmail) qParams.set('rc_email', activeRcEmail);
    const targetUrl = new URL('shibuya_bot_pit.html?' + qParams.toString(), window.location.href).href;
    const iconUrl = new URL('assets/concept_gallery/battlebots_topdown_3d/shibuya_bot_pit_app_icon.jpg?v=icon12', window.location.href).href;

    // 1. If native browser PWA install prompt is ready (Chrome / Edge / Android), trigger it immediately!
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await Promise.race([deferredInstallPrompt.userChoice, new Promise(r => setTimeout(() => r(null), 1500))]);
        deferredInstallPrompt = null;
        if (choice && choice.outcome === 'accepted') {
          if (statusBox) {
            statusBox.innerHTML = '✅ <strong>APEX WRECKERS APP INSTALLED!</strong> Launching arena now...';
            statusBox.classList.add('visible');
          }
          setTimeout(() => window.__launchBotPitInBrowser(), 1200);
          return;
        }
      } catch (_) {}
    }

    // 2. Generate & download a standalone 1-click Apex Wreckers App Launcher file + show platform instructions!
    const launcherHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="Apex Wreckers" />
  <meta name="theme-color" content="#07080c" />
  <title>Apex Wreckers — Standalone App</title>
  <link rel="icon" href="${iconUrl}" />
  <link rel="apple-touch-icon" href="${iconUrl}" />
  <style>
    html, body, iframe { margin: 0; padding: 0; width: 100%; height: 100%; border: none; background: #07080c; overflow: hidden; }
  </style>
</head>
<body>
  <iframe src="${targetUrl}" allow="autoplay; fullscreen; clipboard-write; screen-wake-lock" allowfullscreen></iframe>
</body>
</html>`;

    try {
      const blob = new Blob([launcherHtml], { type: 'text/html' });
      const dlUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = dlUrl;
      a.download = 'Apex_Wreckers_App.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(dlUrl), 4000);
    } catch (_) {}

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '');
    const onIndexPage = !(window.location.pathname || '').toLowerCase().includes('shibuya_bot_pit');
    const installAppUrl = 'shibuya_bot_pit.html?stripe=1&install_app=1';
    const directInstallBtn = onIndexPage
      ? `<div style="margin-top:8px;"><a href="${installAppUrl}" onclick="try{sessionStorage.setItem('rc_from_internal','1');}catch(_){}" style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;background:linear-gradient(180deg,#fbbf24 0%,#d97706 100%);color:#090612;font-family:'Orbitron',sans-serif;font-size:0.68rem;font-weight:900;text-decoration:none;letter-spacing:0.06em;">📲 LAUNCH FULL-SCREEN WEB APP &rarr;</a></div>`
      : '';
    if (statusBox) {
      if (isIOS) {
        statusBox.innerHTML = '📲 <strong>Apex_Wreckers_App.html downloaded!</strong> On iPhone/iPad: tap <strong>Share ⬆️</strong> in Safari and tap <strong>"Add to Home Screen ➕"</strong> to install the full-screen <strong>Apex Wreckers</strong> App Icon!' + directInstallBtn;
      } else {
        statusBox.innerHTML = '✅ <strong>Apex_Wreckers_App.html downloaded!</strong> Open the downloaded file anytime to launch the standalone App (powered by Stripe Checkout), or tap <strong>Install App ➕</strong> in your browser!' + directInstallBtn;
      }
      statusBox.classList.add('visible');
    }
  };
})();
