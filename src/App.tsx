import React, { useCallback, useEffect, useRef, useState } from 'react';
import HeroPhotoCard from './components/HeroPhotoCard';

type SkillCategory = 'all' | 'office' | 'design' | 'ai';

const TYPING_ROLES = [
  'BBA Student in Finance & Banking',
  'Graphics Designer',
  'MS Excel & Data Specialist',
  'AI Tools & Web Enthusiast',
  'Digital Media & Leadership',
];

const NAV_ITEMS = [
  { href: '#home', id: 'home', label: 'Home' },
  { href: '#about', id: 'about', label: 'About' },
  { href: '#skills', id: 'skills', label: 'Skills' },
  { href: '#experience', id: 'experience', label: 'Experience' },
  { href: '#education', id: 'education', label: 'Education' },
  { href: '#certifications', id: 'certifications', label: 'Achievements' },
  { href: '#contact', id: 'contact', label: 'Contact' },
];

const MARQUEE_ITEMS = [
  'Finance & Banking',
  'MS Excel Data Analytics',
  'Graphics Design',
  'AI-Assisted Web Dev',
  'Leadership & Communication',
  'Digital Media',
  'Begum Rokeya University',
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('ahad_theme_v4');
      return saved === 'light' ? 'light' : 'dark';
    }
    return 'dark';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [activeSkillCat, setActiveSkillCat] = useState<SkillCategory>('all');
  const [senderName, setSenderName] = useState('');
  const [senderMessage, setSenderMessage] = useState('');
  const [toast, setToast] = useState<{ visible: boolean; message: string; isError?: boolean }>({
    visible: false,
    message: 'Copied!',
    isError: false,
  });

  const typingRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const homeSectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);
  const scrollTopBtnRef = useRef<HTMLButtonElement | null>(null);
  const scrollTopRingRef = useRef<SVGCircleElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const statsAnimatedRef = useRef(false);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ visible: true, message, isError });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2400);
  }, []);

  // Cleanup toast timer
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // 1. Day/Night Theme Toggle
  useEffect(() => {
    const htmlEl = document.documentElement;
    htmlEl.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('ahad_theme_v4', theme);
  }, [theme]);

  // 2. Typing Effect
  useEffect(() => {
    let ri = 0;
    let ci = 0;
    let del = false;
    let timerId: number;

    const typeLoop = () => {
      const el = typingRef.current;
      if (!el) return;
      const curr = TYPING_ROLES[ri];
      ci = del ? ci - 1 : ci + 1;
      el.textContent = curr.substring(0, ci);
      let speed = del ? 40 : 80;
      if (!del && ci === curr.length) {
        speed = 1800;
        del = true;
      } else if (del && ci === 0) {
        del = false;
        ri = (ri + 1) % TYPING_ROLES.length;
        speed = 350;
      }
      timerId = window.setTimeout(typeLoop, speed);
    };

    typeLoop();
    return () => window.clearTimeout(timerId);
  }, []);

  // 3. Interactive Hero Particle Network Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const homeSection = homeSectionRef.current;
    if (!canvas || !homeSection) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    type Particle = { x: number; y: number; vx: number; vy: number; r: number };
    let particles: Particle[] = [];
    const mouse: { x: number | null; y: number | null } = { x: null, y: null };
    let rafId = 0;

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const count = window.innerWidth < 768 ? 28 : 55;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.55,
        vy: (Math.random() - 0.5) * 0.55,
        r: Math.random() * 2 + 1,
      }));
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    homeSection.addEventListener('mousemove', handleMouseMove);
    homeSection.addEventListener('mouseleave', handleMouseLeave);

    const animateParticles = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isDark = document.documentElement.classList.contains('dark');
      const dotColor = isDark ? 'rgba(56, 189, 248, 0.55)' : 'rgba(14, 165, 233, 0.45)';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dist = Math.hypot(p.x - p2.x, p.y - p2.y);
          if (dist < 120) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 120) * (isDark ? 0.22 : 0.16)})`;
            ctx.lineWidth = 1;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }

        if (mouse.x !== null && mouse.y !== null) {
          const mDist = Math.hypot(p.x - mouse.x, p.y - mouse.y);
          if (mDist < 150) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - mDist / 150) * 0.38})`;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        }
      }
      rafId = window.requestAnimationFrame(animateParticles);
    };

    animateParticles();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      homeSection.removeEventListener('mousemove', handleMouseMove);
      homeSection.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  // 4. Scroll Reveal, Count-Up Stats & Language Rings
  useEffect(() => {
    const timers: number[] = [];
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('show');
            entry.target.querySelectorAll<SVGCircleElement>('.lang-ring').forEach((ring) => {
              if (ring.dataset.offset) {
                ring.style.strokeDashoffset = ring.dataset.offset;
              }
            });
            if (!statsAnimatedRef.current && entry.target.querySelector('.counter')) {
              statsAnimatedRef.current = true;
              entry.target.querySelectorAll<HTMLElement>('.counter').forEach((el) => {
                const target = parseFloat(el.dataset.target || '0');
                const decimals = parseInt(el.dataset.decimals || '0', 10);
                let current = 0;
                const step = target / 40;
                const timer = window.setInterval(() => {
                  current += step;
                  if (current >= target) {
                    el.textContent = target.toFixed(decimals);
                    window.clearInterval(timer);
                  } else {
                    el.textContent = current.toFixed(decimals);
                  }
                }, 25);
                timers.push(timer);
              });
            }
          }
        });
      },
      { threshold: 0.12 }
    );

    const revealEls = document.querySelectorAll('.reveal');
    revealEls.forEach((el) => obs.observe(el));

    return () => {
      obs.disconnect();
      timers.forEach((t) => window.clearInterval(t));
    };
  }, []);

  // 5. Ensure newly filtered skill items are immediately visible
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      document.querySelectorAll('#skills-grid .skill-item').forEach((el) => {
        el.classList.add('show');
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeSkillCat]);

  // 6. Scroll Progress, Active Nav & Floating Back-To-Top Ring
  useEffect(() => {
    const handleScroll = () => {
      const top = document.documentElement.scrollTop || document.body.scrollTop;
      const height =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = height > 0 ? Math.min(Math.max(top / height, 0), 1) : 0;

      if (scrollProgressRef.current) {
        scrollProgressRef.current.style.width = `${progress * 100}%`;
      }
      if (scrollTopRingRef.current) {
        scrollTopRingRef.current.style.strokeDashoffset = `${125.6 - progress * 125.6}`;
      }
      if (scrollTopBtnRef.current) {
        if (top > 300) {
          scrollTopBtnRef.current.classList.remove(
            'opacity-0',
            'pointer-events-none',
            'translate-y-4'
          );
        } else {
          scrollTopBtnRef.current.classList.add(
            'opacity-0',
            'pointer-events-none',
            'translate-y-4'
          );
        }
      }

      const sections = document.querySelectorAll<HTMLElement>('section[id]');
      let currentId = 'home';
      sections.forEach((sec) => {
        if (window.scrollY >= sec.offsetTop - 160) {
          currentId = sec.id;
        }
      });
      setActiveSection(currentId);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Spotlight mouse glow handler
  const handleSpotlightMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  // Copy to clipboard
  const copyText = (value: string, message: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(value)
        .then(() => showToast(message))
        .catch(() => showToast(`Copy manually: ${value}`));
    } else {
      showToast(`Copy manually: ${value}`);
    }
  };

  // WhatsApp & Email Form
  const sendViaWhatsApp = () => {
    const n = senderName.trim();
    const m = senderMessage.trim();
    if (!n || !m) {
      showToast('Please enter your name and message.', true);
      return;
    }
    const url = `https://wa.me/8801806004195?text=${encodeURIComponent(
      `Hello Ahad,\nMy name is ${n}.\n\n${m}`
    )}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const sendViaEmail = () => {
    const n = senderName.trim();
    const m = senderMessage.trim();
    if (!n || !m) {
      showToast('Please enter your name and message.', true);
      return;
    }
    window.location.href = `mailto:aahad4045@gmail.com?subject=${encodeURIComponent(
      `Portfolio Inquiry from ${n}`
    )}&body=${encodeURIComponent(
      `Hello Md. Ahad Hossen,\n\n${m}\n\nBest regards,\n${n}`
    )}`;
  };

  const shouldShowSkill = (cat: Exclude<SkillCategory, 'all'>) =>
    activeSkillCat === 'all' || activeSkillCat === cat;

  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-offwhite text-navy-900 dark:bg-navy-950 dark:text-offwhite transition-colors duration-500">
      {/* Top Scroll Progress Bar */}
      <div
        id="scroll-progress"
        ref={scrollProgressRef}
        className="fixed top-0 left-0 h-[3px] bg-gradient-to-r from-skybrand-400 via-white to-skybrand-500 z-[70]"
        style={{ width: '0%' }}
      />

      {/* FLOATING GLASS NAVBAR */}
      <div className="fixed top-3 left-0 right-0 z-50 px-3 sm:px-6 pointer-events-none">
        <header className="max-w-6xl mx-auto pointer-events-auto rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-navy-900/75 border border-slate-200/80 dark:border-skybrand-400/20 shadow-lg shadow-navy-950/10 transition-all">
          <div className="px-4 sm:px-6 flex items-center justify-between h-16">
            <a href="#home" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-navy-900 via-navy-700 to-skybrand-400 flex items-center justify-center text-white font-extrabold text-base shadow-md shadow-skybrand-500/25 group-hover:rotate-6 transition-transform">
                AH
              </div>
              <div className="leading-none">
                <span className="font-extrabold text-base tracking-tight text-navy-900 dark:text-white">
                  Ahad Hossen
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-skybrand-600 dark:text-skybrand-400 mt-0.5">
                  Portfolio
                </span>
              </div>
            </a>

            <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  className={`nav-link px-3.5 py-2 rounded-xl hover:text-skybrand-500 transition-all ${
                    activeSection === item.id ? 'active' : ''
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                id="theme-toggle"
                type="button"
                aria-label="Toggle Day/Night Mode"
                title="Day / Night Mode"
                onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-skybrand-400/25 text-navy-900 dark:text-skybrand-400 hover:scale-105 transition-all cursor-pointer"
              >
                <i
                  id="theme-icon"
                  className={theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon'}
                />
              </button>

              <a
                href="/assets/aistudio/Ahad_Hossen_CV_5d7c9c48.pdf"
                download="Ahad_Hossen_CV.pdf"
                className="btn-shine hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-skybrand-500 to-skybrand-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-skybrand-500/30 hover:-translate-y-0.5 transition-all"
              >
                <i className="fa-solid fa-cloud-arrow-down" />
                <span>Download CV</span>
              </a>

              <button
                id="mobile-menu-btn"
                type="button"
                aria-label="Menu"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-navy-800 border border-slate-200 dark:border-navy-700 cursor-pointer"
              >
                <i
                  id="menu-icon"
                  className={mobileMenuOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'}
                />
              </button>
            </div>
          </div>

          {/* Mobile Dropdown */}
          <div
            id="mobile-menu"
            className={`${
              mobileMenuOpen ? 'block' : 'hidden'
            } lg:hidden border-t border-slate-200/70 dark:border-navy-700/70 px-4 py-4 space-y-1.5`}
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`mobile-link block px-4 py-2.5 rounded-xl hover:bg-skybrand-500/10 font-semibold text-sm ${
                  activeSection === item.id ? 'bg-skybrand-500/10 text-skybrand-500' : ''
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="/assets/aistudio/Ahad_Hossen_CV_5d7c9c48.pdf"
              download="Ahad_Hossen_CV.pdf"
              className="flex items-center justify-center gap-2 mt-2 px-4 py-3 rounded-xl bg-skybrand-500 text-white font-bold text-sm"
            >
              <i className="fa-solid fa-download" /> Download CV
            </a>
          </div>
        </header>
      </div>

      {/* 1. HERO SECTION */}
      <section
        id="home"
        ref={homeSectionRef}
        className="relative min-h-screen flex flex-col justify-between pt-28 pb-0 bg-grid-pattern overflow-hidden"
      >
        <canvas
          id="hero-canvas"
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-70"
        />

        <div className="absolute top-16 left-[-8%] w-[32rem] h-[32rem] bg-skybrand-500/15 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-12 right-[-6%] w-[28rem] h-[28rem] bg-skybrand-400/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full my-auto py-8 relative z-10">
          <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-12">
            {/* Left (PC) / Bottom (Mobile): Staggered Animated Intro */}
            <div className="w-full lg:w-[56%] text-center lg:text-left">
              <div className="hero-anim-1 inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/85 dark:bg-navy-800/80 backdrop-blur border border-skybrand-400/40 shadow-sm mb-5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-skybrand-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-skybrand-500" />
                </span>
                <span className="text-xs font-bold tracking-wide text-navy-900 dark:text-skybrand-300">
                  Finance &amp; Banking • Graphics &amp; AI
                </span>
              </div>

              <div className="hero-anim-2">
                <p className="text-base sm:text-lg font-bold tracking-wide text-skybrand-600 dark:text-skybrand-400 mb-1">
                  Hello, I&apos;m
                </p>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] text-transparent bg-clip-text bg-gradient-to-r from-navy-900 via-skybrand-600 to-navy-800 dark:from-white dark:via-skybrand-300 dark:to-skybrand-500">
                  Md. Ahad Hossen
                </h1>
              </div>

              <div className="hero-anim-2 mt-4 inline-flex items-center justify-center lg:justify-start gap-2 text-lg sm:text-2xl font-bold text-slate-700 dark:text-slate-200 min-h-[2.2rem]">
                <span className="text-skybrand-500 font-extrabold">&gt;</span>
                <span id="typing-text" ref={typingRef} />
                <span className="typing-cursor" />
              </div>

              <p className="hero-anim-3 mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                BBA student in{' '}
                <strong className="text-navy-900 dark:text-skybrand-300">
                  Finance and Banking (2nd Year)
                </strong>{' '}
                at Begum Rokeya University, Rangpur — combining analytical precision in MS Excel
                with creative graphics design, AI-powered productivity, and active campus
                leadership.
              </p>

              {/* CTA Buttons */}
              <div className="hero-anim-4 mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <a
                  href="/assets/aistudio/Ahad_Hossen_CV_5d7c9c48.pdf"
                  download="Ahad_Hossen_CV.pdf"
                  className="btn-shine inline-flex items-center gap-3 px-7 py-4 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-skybrand-600 dark:from-skybrand-500 dark:to-skybrand-600 text-white font-bold shadow-xl shadow-skybrand-500/25 hover:-translate-y-1 transition-all"
                >
                  <i className="fa-solid fa-file-arrow-down text-lg" />
                  <span>Download CV</span>
                </a>

                <a
                  href="https://wa.me/8801806004195?text=Hello%20Ahad%2C%20I%20saw%20your%20portfolio%20and%20would%20like%20to%20connect."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-7 py-4 rounded-2xl bg-white/90 dark:bg-navy-800/80 backdrop-blur border border-slate-200 dark:border-skybrand-400/30 text-navy-900 dark:text-white hover:border-emerald-400 hover:-translate-y-1 transition-all font-bold shadow-lg"
                >
                  <i className="fa-brands fa-whatsapp text-xl text-emerald-500" />
                  <span>WhatsApp Me</span>
                </a>
              </div>

              {/* Social Dock */}
              <div className="hero-anim-4 mt-9 inline-flex items-center gap-3 p-2 rounded-2xl bg-white/80 dark:bg-navy-900/80 backdrop-blur border border-slate-200/80 dark:border-navy-700/80 shadow-sm">
                <span className="pl-2 pr-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Connect
                </span>
                <a
                  href="https://www.linkedin.com/in/md-ahad-hossen-06236a40a/"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="LinkedIn"
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-[#0A66C2] hover:bg-[#0A66C2] hover:text-white hover:scale-110 transition-all"
                >
                  <i className="fa-brands fa-linkedin-in" />
                </a>
                <a
                  href="https://www.facebook.com/share/1EeT7HTuum/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Facebook"
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-[#1877F2] hover:bg-[#1877F2] hover:text-white hover:scale-110 transition-all"
                >
                  <i className="fa-brands fa-facebook-f" />
                </a>
                <a
                  href="https://wa.me/8801806004195"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="WhatsApp"
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-[#25D366] hover:bg-[#25D366] hover:text-white hover:scale-110 transition-all"
                >
                  <i className="fa-brands fa-whatsapp text-lg" />
                </a>
                <a
                  href="mailto:aahad4045@gmail.com"
                  title="Email"
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-skybrand-500 hover:bg-skybrand-500 hover:text-white hover:scale-110 transition-all"
                >
                  <i className="fa-solid fa-envelope" />
                </a>
              </div>
            </div>

            {/* Right (PC) / Top (Mobile): 3D Studio Arch Photo Frame */}
            <HeroPhotoCard onNotify={showToast} />
          </div>
        </div>

        {/* Bottom Infinite Marquee Ticker */}
        <div className="w-full border-y border-slate-200/80 dark:border-skybrand-400/15 bg-white/75 dark:bg-navy-900/75 backdrop-blur py-3.5 overflow-hidden relative z-10">
          <div className="animate-marquee gap-10 items-center text-xs sm:text-sm font-bold uppercase tracking-widest text-navy-800 dark:text-skybrand-300">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span key={`${item}-${idx}`} className="flex items-center gap-3">
                <i className="fa-solid fa-diamond text-skybrand-500 text-[9px]" /> {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. ABOUT SECTION — BENTO GRID */}
      <section id="about" className="py-24 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4 reveal">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-skybrand-500">
                01 / Profile Overview
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 text-navy-900 dark:text-white">
                About Me
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md">
              Academic focus, career mission, leadership, and multilingual communication overview.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Career Objective + Animated Stats */}
            <div
              onMouseMove={handleSpotlightMove}
              className="md:col-span-7 spotlight-card bg-white dark:bg-navy-900/90 rounded-3xl p-7 sm:p-9 border border-slate-200 dark:border-navy-700/80 shadow-sm reveal"
            >
              <div className="relative z-10">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-skybrand-500/10 text-skybrand-600 dark:text-skybrand-400 text-xs font-bold mb-4">
                  <i className="fa-solid fa-bullseye" /> Career Objective
                </span>
                <p className="text-lg sm:text-xl font-semibold text-navy-900 dark:text-white leading-relaxed">
                  &quot;To obtain a responsible position in the{' '}
                  <span className="text-skybrand-500">Finance and Banking sector</span> where I can
                  apply my skills, gain experience, and contribute to organizational success.&quot;
                </p>
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Pursuing a BBA in Finance &amp; Banking (2nd Year, 2nd Semester) at Begum Rokeya
                  University, Rangpur. Equipped with analytical data skills in MS Excel,
                  professional remote design experience, modern AI tools, and practical involvement
                  in student leadership and digital media communication.
                </p>
                <div className="grid grid-cols-3 gap-4 mt-7 pt-6 border-t border-slate-200 dark:border-navy-700">
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-skybrand-500">
                      <span className="counter" data-target="4.75" data-decimals="2">
                        0
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      HSC GPA / 5.00
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-skybrand-500">
                      <span className="counter" data-target="4.50" data-decimals="2">
                        0
                      </span>
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      SSC GPA / 5.00
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold text-skybrand-500">
                      <span className="counter" data-target="10" data-decimals="0">
                        0
                      </span>
                      +
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Software &amp; AI Tools
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Personal Details with One-Click Copy */}
            <div className="md:col-span-5 bg-gradient-to-br from-navy-900 via-navy-800 to-skybrand-900/90 text-white rounded-3xl p-7 sm:p-8 border border-skybrand-400/30 shadow-xl flex flex-col justify-between reveal reveal-d1">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-xs font-bold uppercase tracking-widest text-skybrand-300">
                    Personal Details
                  </span>
                  <i className="fa-solid fa-id-card text-skybrand-400 text-xl" />
                </div>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <i className="fa-solid fa-location-dot text-skybrand-400 mt-1 w-4" />
                    <div>
                      <p className="text-[11px] text-slate-400">Address</p>
                      <p className="font-semibold">Sardar Para, Cadet College, Rangpur-5404</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <i className="fa-solid fa-phone text-skybrand-400 mt-1 w-4" />
                      <div>
                        <p className="text-[11px] text-slate-400">Phone / WhatsApp</p>
                        <p className="font-semibold">+8801806004195</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText('+8801806004195', 'Phone number copied!')}
                      title="Copy Phone"
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-skybrand-500 flex items-center justify-center text-xs transition-colors cursor-pointer"
                    >
                      <i className="fa-regular fa-copy" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <i className="fa-solid fa-envelope text-skybrand-400 mt-1 w-4" />
                      <div>
                        <p className="text-[11px] text-slate-400">Email</p>
                        <p className="font-semibold">aahad4045@gmail.com</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText('aahad4045@gmail.com', 'Email address copied!')}
                      title="Copy Email"
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-skybrand-500 flex items-center justify-center text-xs transition-colors cursor-pointer"
                    >
                      <i className="fa-regular fa-copy" />
                    </button>
                  </div>
                  <div className="flex items-start gap-3">
                    <i className="fa-solid fa-university text-skybrand-400 mt-1 w-4" />
                    <div>
                      <p className="text-[11px] text-slate-400">University</p>
                      <p className="font-semibold">Begum Rokeya University, Rangpur</p>
                    </div>
                  </div>
                </div>
              </div>
              <a
                href="#contact"
                className="mt-6 inline-flex items-center justify-between px-4 py-3 rounded-xl bg-white/10 hover:bg-skybrand-500 text-sm font-bold transition-colors"
              >
                <span>Get in Touch</span>
                <i className="fa-solid fa-arrow-right" />
              </a>
            </div>

            {/* Language Proficiency Row */}
            <div
              onMouseMove={handleSpotlightMove}
              className="md:col-span-12 spotlight-card bg-white dark:bg-navy-900/90 rounded-3xl p-7 sm:p-8 border border-slate-200 dark:border-navy-700/80 shadow-sm reveal reveal-d2"
            >
              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="lg:w-1/3">
                  <span className="text-xs font-bold uppercase tracking-widest text-skybrand-500">
                    Communication
                  </span>
                  <h3 className="text-xl font-extrabold mt-1 flex items-center gap-2">
                    <i className="fa-solid fa-language text-skybrand-500" /> Language Proficiency
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Effective communication across regional and international business languages.
                  </p>
                </div>

                <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800">
                    <div className="relative w-16 h-16 shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          className="text-slate-200 dark:text-navy-800"
                        />
                        <circle
                          className="lang-ring"
                          data-offset="0"
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="#0EA5E9"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray="176"
                          strokeDashoffset="176"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold">
                        100%
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">Bangla</p>
                      <p className="text-xs text-skybrand-500 font-semibold">Fluent</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800">
                    <div className="relative w-16 h-16 shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          className="text-slate-200 dark:text-navy-800"
                        />
                        <circle
                          className="lang-ring"
                          data-offset="44"
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray="176"
                          strokeDashoffset="176"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold">
                        75%
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">English</p>
                      <p className="text-xs text-skybrand-500 font-semibold">Intermediate</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-navy-950/60 border border-slate-200/70 dark:border-navy-800">
                    <div className="relative w-16 h-16 shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          className="text-slate-200 dark:text-navy-800"
                        />
                        <circle
                          className="lang-ring"
                          data-offset="62"
                          cx="32"
                          cy="32"
                          r="28"
                          fill="none"
                          stroke="#7DD3FC"
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray="176"
                          strokeDashoffset="176"
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold">
                        65%
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">Hindi</p>
                      <p className="text-xs text-skybrand-500 font-semibold">Listening</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SKILLS SECTION — INTERACTIVE FILTER + REAL APPLICATION ICONS */}
      <section
        id="skills"
        className="py-24 bg-slate-100/80 dark:bg-navy-900/50 border-y border-slate-200/80 dark:border-navy-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12 reveal">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-skybrand-500">
                02 / Technical Arsenal
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 text-navy-900 dark:text-white">
                Software, Design &amp; AI Skills
              </h2>
            </div>

            <div className="inline-flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white dark:bg-navy-950 border border-slate-200 dark:border-navy-700 shadow-sm">
              {(
                [
                  { id: 'all', label: 'All Tools' },
                  { id: 'office', label: 'Office & Data' },
                  { id: 'design', label: 'Design Studio' },
                  { id: 'ai', label: 'AI & Web' },
                ] as { id: SkillCategory; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSkillCat(tab.id)}
                  className={
                    activeSkillCat === tab.id
                      ? 'skill-tab active px-4 py-2 rounded-xl text-xs font-bold bg-skybrand-500 text-white shadow-md shadow-skybrand-500/25 transition-all cursor-pointer'
                      : 'skill-tab px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-skybrand-500 transition-all cursor-pointer'
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div id="skills-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* MS Excel */}
            {shouldShowSkill('office') && (
              <div
                data-cat="office"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3.5">
                      <svg className="w-11 h-11" viewBox="0 0 48 48">
                        <rect x="14" y="6" width="28" height="36" rx="3" fill="#185C37" />
                        <rect x="24" y="6" width="18" height="12" rx="2" fill="#33C481" />
                        <rect x="24" y="18" width="18" height="12" fill="#21A366" />
                        <rect x="24" y="30" width="18" height="12" rx="2" fill="#107C41" />
                        <rect x="4" y="12" width="24" height="24" rx="3" fill="#107C41" />
                        <path
                          d="M10.5 18.5L14.5 24L10.3 29.5H13.3L16 25.8L18.7 29.5H21.7L17.5 24L21.5 18.5H18.5L16 22L13.5 18.5H10.5Z"
                          fill="#FFF"
                        />
                      </svg>
                      <div>
                        <h3 className="font-bold text-base">MS Excel</h3>
                        <p className="text-[11px] font-semibold text-emerald-500">
                          Data &amp; Spreadsheets
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 text-[10px] font-bold">
                      Core
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-navy-800">
                      Data Entry
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-navy-800">
                      Formulas
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-navy-800">
                      Sorting &amp; Filtering
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-navy-800">
                      Charts
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* MS Word & PowerPoint */}
            {shouldShowSkill('office') && (
              <div
                data-cat="office"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2.5 mb-4">
                    <svg className="w-10 h-10" viewBox="0 0 48 48">
                      <rect x="14" y="6" width="28" height="36" rx="3" fill="#185ABD" />
                      <rect x="14" y="6" width="28" height="9" rx="2" fill="#41A5EE" />
                      <rect x="14" y="15" width="28" height="9" fill="#2B7CD3" />
                      <rect x="4" y="12" width="24" height="24" rx="3" fill="#185ABD" />
                      <path
                        d="M9 18.5H11.8L13.7 26.2L15.8 18.5H18.3L20.3 26.2L22.3 18.5H25L21.8 29.5H19.1L17 22.1L14.9 29.5H12.2L9 18.5Z"
                        fill="#FFF"
                      />
                    </svg>
                    <svg className="w-10 h-10" viewBox="0 0 48 48">
                      <circle cx="28" cy="24" r="16" fill="#C43E1C" />
                      <path d="M28 8A16 16 0 0 1 44 24H28V8Z" fill="#FF8F6B" />
                      <rect x="4" y="12" width="24" height="24" rx="3" fill="#C43E1C" />
                      <path
                        d="M11 18.5H16.5C19 18.5 20.6 20 20.6 22.3C20.6 24.6 19 26.1 16.5 26.1H13.7V29.5H11V18.5ZM13.7 20.7V23.9H16.1C17.3 23.9 18 23.3 18 22.3C18 21.3 17.3 20.7 16.1 20.7H13.7Z"
                        fill="#FFF"
                      />
                    </svg>
                    <div>
                      <h3 className="font-bold text-base">Word &amp; PowerPoint</h3>
                      <p className="text-[11px] font-semibold text-skybrand-500">
                        Office Productivity
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Executive documentation, business reporting, and corporate slide presentations.
                  </p>
                </div>
              </div>
            )}

            {/* Adobe Photoshop */}
            {shouldShowSkill('design') && (
              <div
                data-cat="design"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-3.5 mb-3">
                    <svg className="w-11 h-11" viewBox="0 0 48 48">
                      <rect x="4" y="4" width="40" height="40" rx="9" fill="#001E36" />
                      <text
                        x="24"
                        y="31"
                        textAnchor="middle"
                        fill="#31A8FF"
                        fontFamily="Arial, sans-serif"
                        fontWeight="800"
                        fontSize="20"
                      >
                        Ps
                      </text>
                    </svg>
                    <div>
                      <h3 className="font-bold text-base">Adobe Photoshop</h3>
                      <p className="text-[11px] font-semibold text-skybrand-400">
                        Image &amp; Creatives
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Social media banners, photo retouching, and visual marketing campaigns.
                  </p>
                </div>
              </div>
            )}

            {/* Adobe Illustrator & Canva */}
            {shouldShowSkill('design') && (
              <div
                data-cat="design"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2.5 mb-3">
                    <svg className="w-10 h-10" viewBox="0 0 48 48">
                      <rect x="4" y="4" width="40" height="40" rx="9" fill="#330000" />
                      <text
                        x="24"
                        y="31"
                        textAnchor="middle"
                        fill="#FF9A00"
                        fontFamily="Arial, sans-serif"
                        fontWeight="800"
                        fontSize="20"
                      >
                        Ai
                      </text>
                    </svg>
                    <svg className="w-10 h-10" viewBox="0 0 48 48">
                      <defs>
                        <linearGradient id="cG" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#00C4CC" />
                          <stop offset="100%" stopColor="#7D2AE8" />
                        </linearGradient>
                      </defs>
                      <circle cx="24" cy="24" r="20" fill="url(#cG)" />
                      <text
                        x="24"
                        y="30"
                        textAnchor="middle"
                        fill="#FFF"
                        fontFamily="Georgia, serif"
                        fontStyle="italic"
                        fontWeight="700"
                        fontSize="18"
                      >
                        C
                      </text>
                    </svg>
                    <div>
                      <h3 className="font-bold text-base">Illustrator &amp; Canva</h3>
                      <p className="text-[11px] font-semibold text-amber-500">
                        Branding &amp; Vectors
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Clean vector logos, brand identity kits, and rapid digital posters.
                  </p>
                </div>
              </div>
            )}

            {/* HTML, CSS, JS */}
            {shouldShowSkill('ai') && (
              <div
                data-cat="ai"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                    <svg className="w-9 h-9" viewBox="0 0 32 32">
                      <path fill="#E44D26" d="M5.9 27.2L3.7 2h24.6l-2.2 25.2L16 30z" />
                      <path fill="#F16529" d="M16 27.8l8.1-2.2 1.9-21.5H16z" />
                      <path
                        fill="#FFF"
                        d="M16 13.4v3.1h3.7l-.3 3.9-3.4.9v3.2l6.4-1.8.8-8.8H16zm0-6.2v3.1h7.3l.3-3.1H16z"
                      />
                    </svg>
                    <svg className="w-9 h-9" viewBox="0 0 32 32">
                      <path fill="#1572B6" d="M5.9 27.2L3.7 2h24.6l-2.2 25.2L16 30z" />
                      <path fill="#33A9DC" d="M16 27.8l8.1-2.2 1.9-21.5H16z" />
                      <path
                        fill="#FFF"
                        d="M16 13.2h4.1l.3-3.2H16V6.9h7.6l-.9 9.4H16z"
                      />
                    </svg>
                    <svg className="w-9 h-9 rounded-md" viewBox="0 0 32 32">
                      <rect width="32" height="32" rx="4" fill="#F7DF1E" />
                      <path
                        d="M21.2 24.4c.6 1 1.4 1.7 2.8 1.7 1.2 0 1.9-.6 1.9-1.4 0-1-.8-1.3-2.1-1.9l-.7-.3c-2.1-.9-3.5-2-3.5-4.3 0-2.1 1.6-3.8 4.2-3.8 1.8 0 3.1.6 4.1 2.3l-2.2 1.4c-.5-.9-1-1.2-1.9-1.2-.8 0-1.4.5-1.4 1.2 0 .9.5 1.2 1.8 1.8l.7.3c2.4 1 3.8 2.1 3.8 4.4 0 2.5-2 3.9-4.7 3.9-2.6 0-4.3-1.2-5.1-2.9l2.4-1.2zm-9.6.2c.5.8.9 1.5 1.9 1.5 1 0 1.6-.4 1.6-1.9V14.8h2.9v9.5c0 2.9-1.7 4.2-4.2 4.2-2.3 0-3.6-1.2-4.2-2.6l2-1.3z"
                        fill="#000"
                      />
                    </svg>
                    <div className="ml-1">
                      <h3 className="font-bold text-base">HTML, CSS &amp; JS</h3>
                      <p className="text-[11px] font-semibold text-skybrand-500">Web Basics</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Building clean, structured &amp; responsive front-end web interfaces.
                  </p>
                </div>
              </div>
            )}

            {/* AI Ecosystem */}
            {shouldShowSkill('ai') && (
              <div
                data-cat="ai"
                onMouseMove={handleSpotlightMove}
                className="skill-item spotlight-card bg-white dark:bg-navy-900 rounded-2xl p-6 border border-slate-200 dark:border-navy-700/80 hover:border-skybrand-400 hover:-translate-y-1 transition-all reveal"
              >
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-9 h-9 rounded-lg bg-[#10A37F]/15 text-[#10A37F] flex items-center justify-center">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07z" />
                      </svg>
                    </span>
                    <span className="w-9 h-9 rounded-lg bg-skybrand-500/15 flex items-center justify-center">
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="#38BDF8"
                          d="M12 2C12.3 7.3 16.7 11.7 22 12c-5.3.3-9.7 4.7-10 10-.3-5.3-4.7-9.7-10-10 5.3-.3 9.7-4.7 10-10z"
                        />
                      </svg>
                    </span>
                    <span className="w-9 h-9 rounded-lg bg-[#D97757]/15 text-[#D97757] flex items-center justify-center">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l1.6 5.9 5.3-3-3 5.3L22 12l-6.1 1.8 3 5.3-5.3-3L12 22l-1.6-5.9-5.3 3 3-5.3L2 12l6.1-1.8-3-5.3 5.3 3z" />
                      </svg>
                    </span>
                    <div className="ml-1">
                      <h3 className="font-bold text-sm">AI Suite &amp; AI Web Dev</h3>
                      <p className="text-[11px] font-semibold text-skybrand-500">Modern Workflow</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    ChatGPT, Google Gemini, Claude, Google AI Studio &amp; Antigravity.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. EXPERIENCE & VOLUNTEERING */}
      <section id="experience" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 reveal">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-skybrand-500">
              03 / Career &amp; Leadership
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 text-navy-900 dark:text-white">
              Experience &amp; Volunteering
            </h2>
          </div>

          <div className="space-y-8 max-w-5xl mx-auto">
            {/* Existing: Dreamland IT Institute */}
            <div className="group grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 shadow-sm hover:shadow-2xl hover:border-skybrand-400 transition-all reveal">
              <div className="md:col-span-4 bg-gradient-to-br from-navy-900 to-navy-800 text-white p-7 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-skybrand-500/20 text-skybrand-300 text-xs font-bold mb-4">
                    Work Experience
                  </span>
                  <p className="text-sm font-bold text-skybrand-400">
                    <i className="fa-regular fa-calendar mr-2" />
                    Mar 2023 – Nov 2023
                  </p>
                  <p className="text-xs text-slate-300 mt-1">Remote Position</p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <i className="fa-solid fa-building text-skybrand-400" /> Dreamland IT Institute
                </div>
              </div>
              <div className="md:col-span-8 p-7 sm:p-8 flex flex-col justify-center">
                <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white group-hover:text-skybrand-500 transition-colors">
                  Graphics Designer (Remote)
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Created
                    promotional graphics, social media creatives, and visual assets using Photoshop
                    &amp; Illustrator.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Maintained
                    remote collaboration and timely delivery across multiple design sprints.
                  </li>
                </ul>
                <div className="flex flex-wrap gap-2 mt-5">
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Photoshop
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Illustrator
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Remote Collaboration
                  </span>
                </div>
              </div>
            </div>

            {/* Existing: IPCS, Santhia */}
            <div className="group grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 shadow-sm hover:shadow-2xl hover:border-skybrand-400 transition-all reveal reveal-d1">
              <div className="md:col-span-4 bg-gradient-to-br from-skybrand-600 to-navy-900 text-white p-7 flex flex-col justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold mb-4">
                    <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" /> Active
                    Volunteer
                  </span>
                  <p className="text-sm font-bold text-skybrand-200">
                    <i className="fa-regular fa-calendar mr-2" />
                    Jan 2026 – Present
                  </p>
                  <p className="text-xs text-skybrand-100 mt-1">Community Leadership</p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-skybrand-100">
                  <i className="fa-solid fa-people-group" /> IPCS, Santhia
                </div>
              </div>
              <div className="md:col-span-8 p-7 sm:p-8 flex flex-col justify-center">
                <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white group-hover:text-skybrand-500 transition-colors">
                  Representative
                </h3>
                <p className="text-sm font-semibold text-skybrand-600 dark:text-skybrand-400 mt-1">
                  Ichamati Publication Community, Santhia (IPCS)
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Coordinating
                    community initiatives, outreach programs, and publication activities.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Strengthening
                    public engagement, communication, and collaborative teamwork.
                  </li>
                </ul>
              </div>
            </div>

            {/* New: Pabna District Students’ Welfare Association */}
            <div className="group grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 shadow-sm hover:shadow-2xl hover:border-skybrand-400 transition-all reveal reveal-d2">
              <div className="md:col-span-4 bg-gradient-to-br from-navy-900 via-navy-800 to-skybrand-800 text-white p-7 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-skybrand-500/20 text-skybrand-300 text-xs font-bold mb-4">
                    Leadership &amp; Organization
                  </span>
                  <p className="text-sm font-bold text-skybrand-300">
                    <i className="fa-regular fa-calendar mr-2" />
                    Term: 2026–2027
                  </p>
                  <p className="text-xs text-slate-300 mt-1">Student Welfare Association</p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <i className="fa-solid fa-bullhorn text-skybrand-400 shrink-0" />
                  <span>Pabna District Students&rsquo; Welfare Association</span>
                </div>
              </div>
              <div className="md:col-span-8 p-7 sm:p-8 flex flex-col justify-center">
                <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white group-hover:text-skybrand-500 transition-colors">
                  Publicity Secretary
                </h3>
                <p className="text-sm font-semibold text-skybrand-600 dark:text-skybrand-400 mt-1">
                  Pabna District Students&rsquo; Welfare Association
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Supporting
                    publicity, media communication, and promotional activities.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Sharing
                    organizational updates and information.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Helping
                    maintain communication and engagement among students.
                  </li>
                </ul>
                <div className="flex flex-wrap gap-2 mt-5">
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Publicity
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Media Communication
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Student Engagement
                  </span>
                </div>
              </div>
            </div>

            {/* New: BRUR Insiders */}
            <div className="group grid grid-cols-1 md:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 shadow-sm hover:shadow-2xl hover:border-skybrand-400 transition-all reveal reveal-d3">
              <div className="md:col-span-4 bg-gradient-to-br from-skybrand-700 to-navy-950 text-white p-7 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-skybrand-200 text-xs font-bold mb-4">
                    Digital Media
                  </span>
                  <p className="text-sm font-bold text-skybrand-200">
                    <i className="fa-regular fa-clock mr-2" />
                    Duration: One Year
                  </p>
                  <p className="text-xs text-skybrand-100/90 mt-1">University Community</p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-skybrand-100">
                  <i className="fa-solid fa-globe text-skybrand-300 shrink-0" />
                  <span>BRUR Insiders</span>
                </div>
              </div>
              <div className="md:col-span-8 p-7 sm:p-8 flex flex-col justify-center">
                <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white group-hover:text-skybrand-500 transition-colors">
                  Page Administrator
                </h3>
                <p className="text-sm font-semibold text-skybrand-600 dark:text-skybrand-400 mt-1">
                  BRUR Insiders
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Supporting
                    page administration and promotional activities.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Assisting with
                    digital content coordination and communication.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <i className="fa-solid fa-angle-right text-skybrand-500 mt-1" /> Contributing
                    to audience engagement within the university community.
                  </li>
                </ul>
                <div className="flex flex-wrap gap-2 mt-5">
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Page Administration
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Digital Content
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 text-xs font-semibold">
                    Community Engagement
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. EDUCATION — 3-STAGE PROGRESSIVE MILESTONE TRACK */}
      <section
        id="education"
        className="py-24 bg-slate-100/80 dark:bg-navy-900/50 border-y border-slate-200/80 dark:border-navy-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-4 reveal">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-skybrand-500">
                04 / Academic Track
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 text-navy-900 dark:text-white">
                Education Milestones
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Consistent academic progression leading to Finance &amp; Banking.
            </p>
          </div>

          <div className="relative">
            <div className="hidden lg:block absolute top-8 left-0 right-0 h-0.5 bg-gradient-to-r from-skybrand-500/30 via-skybrand-400 to-skybrand-500 z-0" />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 relative z-10">
              {/* SSC */}
              <div className="bg-white dark:bg-navy-900 rounded-3xl p-7 border border-slate-200 dark:border-navy-700 hover:border-skybrand-400 transition-all shadow-sm reveal">
                <div className="flex items-center justify-between mb-6">
                  <span className="w-12 h-12 rounded-2xl bg-navy-900 dark:bg-navy-800 text-skybrand-400 font-extrabold flex items-center justify-center border border-skybrand-400/30">
                    01
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
                    GPA: 4.50 / 5.00
                  </span>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  2022 • Rajshahi Board
                </span>
                <h3 className="text-lg font-extrabold mt-1 text-navy-900 dark:text-white">
                  Secondary School Certificate (SSC)
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                  Bangabandhu Adarsha High School
                </p>
              </div>

              {/* HSC */}
              <div className="bg-white dark:bg-navy-900 rounded-3xl p-7 border border-slate-200 dark:border-navy-700 hover:border-skybrand-400 transition-all shadow-sm reveal reveal-d1">
                <div className="flex items-center justify-between mb-6">
                  <span className="w-12 h-12 rounded-2xl bg-navy-900 dark:bg-navy-800 text-skybrand-400 font-extrabold flex items-center justify-center border border-skybrand-400/30">
                    02
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold">
                    GPA: 4.75 / 5.00
                  </span>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  2024 • Rajshahi Board
                </span>
                <h3 className="text-lg font-extrabold mt-1 text-navy-900 dark:text-white">
                  Higher Secondary Certificate (HSC)
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                  Al-Hera Academy (School &amp; College)
                </p>
              </div>

              {/* BBA 2nd Year 2nd Semester */}
              <div className="bg-gradient-to-br from-navy-900 via-navy-850 to-navy-800 text-white rounded-3xl p-7 border-2 border-skybrand-400 shadow-xl shadow-skybrand-500/15 reveal reveal-d2">
                <div className="flex items-center justify-between mb-6">
                  <span className="w-12 h-12 rounded-2xl bg-skybrand-500 text-white font-extrabold flex items-center justify-center shadow-lg shadow-skybrand-500/40">
                    03
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-skybrand-400/20 text-skybrand-300 text-xs font-extrabold">
                    <span className="w-2 h-2 rounded-full bg-skybrand-400 animate-ping" /> Ongoing
                  </span>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-skybrand-300">
                  2nd Year (2nd Semester) • BBA
                </span>
                <h3 className="text-lg font-extrabold mt-1">BBA in Finance &amp; Banking</h3>
                <p className="text-sm text-slate-300 mt-2">Begum Rokeya University, Rangpur</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. ACHIEVEMENTS & CERTIFICATIONS */}
      <section id="certifications" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 reveal">
            <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-skybrand-500">
              05 / Credentials
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-2 text-navy-900 dark:text-white">
              Achievements &amp; Certifications
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 max-w-6xl mx-auto">
            {/* Existing Certificate 1 */}
            <div className="btn-shine bg-white dark:bg-navy-900 rounded-3xl p-8 border-2 border-slate-200 dark:border-skybrand-400/25 shadow-lg relative overflow-hidden hover:-translate-y-1 transition-all flex flex-col reveal">
              <div className="absolute top-0 right-0 w-24 h-24 bg-skybrand-500/10 rounded-bl-full pointer-events-none" />
              <div className="flex items-center gap-4 mb-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-800 text-white flex items-center justify-center text-2xl shadow-lg shrink-0">
                  <i className="fa-solid fa-award" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-skybrand-500">
                    Verified Certificate
                  </span>
                  <h3 className="text-lg font-extrabold text-navy-900 dark:text-white leading-snug">
                    Government Certified Computer Training Course
                  </h3>
                </div>
              </div>
              <p className="mt-auto text-sm text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-navy-700 pt-4 relative z-10">
                <i className="fa-solid fa-building-columns text-skybrand-500 mr-2" />
                Bangladesh Youth Technical Computer Training Development Ltd.
              </p>
            </div>

            {/* Existing Certificate 2 */}
            <div className="btn-shine bg-white dark:bg-navy-900 rounded-3xl p-8 border-2 border-slate-200 dark:border-skybrand-400/25 shadow-lg relative overflow-hidden hover:-translate-y-1 transition-all flex flex-col reveal reveal-d1">
              <div className="absolute top-0 right-0 w-24 h-24 bg-skybrand-500/10 rounded-bl-full pointer-events-none" />
              <div className="flex items-center gap-4 mb-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-800 text-white flex items-center justify-center text-2xl shadow-lg shrink-0">
                  <i className="fa-solid fa-certificate" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-skybrand-500">
                    Skill Certification
                  </span>
                  <h3 className="text-lg font-extrabold text-navy-900 dark:text-white leading-snug">
                    DATA ENTRY দিয়ে FREELANCING Certificate
                  </h3>
                </div>
              </div>
              <p className="mt-auto text-sm text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-navy-700 pt-4 relative z-10">
                <i className="fa-solid fa-graduation-cap text-skybrand-500 mr-2" />
                Ten Minute School
              </p>
            </div>

            {/* New Achievement: Award for Tireless Effort & Dedication */}
            <div className="md:col-span-2 lg:col-span-1 btn-shine bg-white dark:bg-navy-900 rounded-3xl p-8 border-2 border-slate-200 dark:border-skybrand-400/25 shadow-lg relative overflow-hidden hover:-translate-y-1 transition-all flex flex-col reveal reveal-d2">
              <div className="absolute top-0 right-0 w-24 h-24 bg-skybrand-500/10 rounded-bl-full pointer-events-none" />
              <div className="flex items-center gap-4 mb-5 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-skybrand-500 to-navy-800 text-white flex items-center justify-center text-2xl shadow-lg shrink-0">
                  <i className="fa-solid fa-trophy" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-skybrand-500">
                    Achievement • 2026
                  </span>
                  <h3 className="text-lg font-extrabold text-navy-900 dark:text-white leading-snug">
                    Award for Tireless Effort &amp; Dedication
                  </h3>
                </div>
              </div>
              <div className="mt-auto text-sm text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-navy-700 pt-4 space-y-1.5 relative z-10">
                <p className="font-semibold text-navy-900 dark:text-slate-200">
                  <i className="fa-solid fa-medal text-skybrand-500 mr-2" />
                  Sports Week 2026
                </p>
                <p>
                  <i className="fa-solid fa-building-columns text-skybrand-500 mr-2" />
                  Department of Finance &amp; Banking
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 pl-6">
                  Begum Rokeya University, Rangpur
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CONTACT COMMAND CENTER */}
      <section
        id="contact"
        className="py-24 bg-slate-100/80 dark:bg-navy-900/50 border-t border-slate-200/80 dark:border-navy-800/80"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] overflow-hidden bg-white dark:bg-navy-900 border border-slate-200 dark:border-skybrand-400/25 shadow-2xl grid grid-cols-1 lg:grid-cols-12 reveal">
            <div className="lg:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-skybrand-900/80 text-white p-8 sm:p-10 flex flex-col justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-skybrand-400">
                  06 / Contact Hub
                </span>
                <h2 className="text-3xl font-extrabold mt-2">Let&apos;s Connect</h2>
                <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                  Interested in hiring or collaborating? Reach me instantly via WhatsApp, Email,
                  LinkedIn, or Facebook.
                </p>

                <div className="mt-8 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-white/10 border border-white/10 hover:border-emerald-400 transition-all">
                    <a
                      href="https://wa.me/8801806004195"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3.5 flex-1 min-w-0"
                    >
                      <i className="fa-brands fa-whatsapp text-2xl text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-300">WhatsApp Direct</p>
                        <p className="text-sm font-bold truncate">+8801806004195</p>
                      </div>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText('+8801806004195', 'Phone number copied!')}
                      title="Copy Phone"
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-emerald-500 flex items-center justify-center text-xs transition-colors cursor-pointer shrink-0"
                    >
                      <i className="fa-regular fa-copy" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-white/10 border border-white/10 hover:border-skybrand-400 transition-all">
                    <a
                      href="mailto:aahad4045@gmail.com"
                      className="flex items-center gap-3.5 flex-1 min-w-0"
                    >
                      <i className="fa-solid fa-envelope text-xl text-skybrand-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-300">Direct Email</p>
                        <p className="text-sm font-bold truncate">aahad4045@gmail.com</p>
                      </div>
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText('aahad4045@gmail.com', 'Email address copied!')}
                      title="Copy Email"
                      className="w-8 h-8 rounded-lg bg-white/10 hover:bg-skybrand-500 flex items-center justify-center text-xs transition-colors cursor-pointer shrink-0"
                    >
                      <i className="fa-regular fa-copy" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/15 flex items-center gap-3">
                <a
                  href="https://www.linkedin.com/in/md-ahad-hossen-06236a40a/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-[#0A66C2] text-center text-xs font-bold transition-colors"
                >
                  <i className="fa-brands fa-linkedin-in mr-1.5" /> LinkedIn
                </a>
                <a
                  href="https://www.facebook.com/share/1EeT7HTuum/?mibextid=wwXIfr"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-[#1877F2] text-center text-xs font-bold transition-colors"
                >
                  <i className="fa-brands fa-facebook-f mr-1.5" /> Facebook
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
              <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white">
                Send a Direct Message
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6">
                Your message will launch directly into my WhatsApp or Email inbox.
              </p>

              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300"
                  >
                    Your Name / Company
                  </label>
                  <input
                    type="text"
                    id="sender-name"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g., HR Manager, ABC Bank"
                    className="w-full px-4 py-3.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 focus:outline-none focus:border-skybrand-400 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-message"
                    className="block text-xs font-bold uppercase tracking-wider mb-1.5 text-slate-600 dark:text-slate-300"
                  >
                    Message
                  </label>
                  <textarea
                    id="sender-message"
                    rows={4}
                    value={senderMessage}
                    onChange={(e) => setSenderMessage(e.target.value)}
                    placeholder="Write your message or interview details..."
                    className="w-full px-4 py-3.5 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 focus:outline-none focus:border-skybrand-400 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={sendViaWhatsApp}
                    className="btn-shine flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    <i className="fa-brands fa-whatsapp text-lg" /> Send on WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={sendViaEmail}
                    className="btn-shine flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-skybrand-500 hover:bg-skybrand-600 text-white font-bold text-sm shadow-lg shadow-skybrand-500/20 transition-all cursor-pointer"
                  >
                    <i className="fa-solid fa-paper-plane" /> Send via Email
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-8 bg-navy-950 text-slate-400 border-t border-navy-800 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>
            &copy; <span id="year">{year}</span>{' '}
            <strong className="text-white">Md. Ahad Hossen</strong> • Rangpur, Bangladesh
          </p>
          <p className="text-slate-500">Finance &amp; Banking • Graphics, Data &amp; Leadership</p>
        </div>
      </footer>

      {/* FLOATING CIRCULAR PROGRESS BACK-TO-TOP BUTTON */}
      <button
        id="scroll-top-btn"
        ref={scrollTopBtnRef}
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to Top"
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-white dark:bg-navy-800 text-skybrand-500 shadow-xl border border-slate-200 dark:border-skybrand-400/30 flex items-center justify-center opacity-0 pointer-events-none translate-y-4 transition-all duration-300 cursor-pointer hover:scale-110"
      >
        <svg className="w-12 h-12 -rotate-90 absolute inset-0" viewBox="0 0 48 48">
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="opacity-15"
          />
          <circle
            id="scroll-top-ring"
            ref={scrollTopRingRef}
            cx="24"
            cy="24"
            r="20"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="125.6"
            strokeDashoffset="125.6"
          />
        </svg>
        <i className="fa-solid fa-arrow-up text-sm relative z-10" />
      </button>

      {/* MODERN TOAST NOTIFICATION */}
      <div
        id="toast"
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] px-5 py-3 rounded-2xl bg-navy-900/95 text-white border shadow-2xl backdrop-blur-md text-xs font-bold flex items-center gap-2.5 transition-all duration-300 ${
          toast.isError ? 'border-amber-400/50' : 'border-skybrand-400/40'
        } ${toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none translate-y-4'}`}
      >
        <i
          className={`fa-solid text-base ${
            toast.isError
              ? 'fa-circle-exclamation text-amber-400'
              : 'fa-circle-check text-emerald-400'
          }`}
        />
        <span id="toast-msg">{toast.message}</span>
      </div>
    </div>
  );
}
