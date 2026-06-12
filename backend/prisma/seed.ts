// CyberWatch — Database Seed
// Run: npx ts-node prisma/seed.ts

import { PrismaClient, Severity, ThreatType, Industry, FeedSource } from '@prisma/client'
import * as argon2 from 'argon2'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding CyberWatch database...')

  // ── Admin User ─────────────────────────────────────────────────
  const adminHash = await argon2.hash('Admin@CyberWatch2025!', { type: argon2.argon2id })

  const admin = await prisma.user.upsert({
    where:  { email: 'admin@cyberwatch.in' },
    update: {},
    create: {
      alias:        'CyberAdmin0001',
      email:        'admin@cyberwatch.in',
      passwordHash: adminHash,
      role:         'admin',
      isVerified:   true,
      encryptedName: 'encrypted:admin',
      reputation:   1000,
    },
  })

  const mod = await prisma.user.upsert({
    where:  { email: 'mod@cyberwatch.in' },
    update: {},
    create: {
      alias:        'SecureOps_Mod',
      email:        'mod@cyberwatch.in',
      passwordHash: await argon2.hash('Mod@CyberWatch2025!', { type: argon2.argon2id }),
      role:         'moderator',
      isVerified:   true,
      encryptedName: 'encrypted:mod',
      reputation:   500,
    },
  })

  console.log(`✅ Created admin: ${admin.alias}, moderator: ${mod.alias}`)

  // ── Feed Source Status ─────────────────────────────────────────
  const feedSources = [
    { id: 'cert_in',         name: 'CERT-In',           type: 'rss',   status: 'online' },
    { id: 'nciipc',          name: 'NCIIPC',            type: 'rss',   status: 'online' },
    { id: 'cisa',            name: 'CISA',              type: 'api',   status: 'online' },
    { id: 'nvd',             name: 'NIST NVD',          type: 'api',   status: 'online' },
    { id: 'alienvault_otx',  name: 'AlienVault OTX',    type: 'api',   status: 'online' },
    { id: 'abuseipdb',       name: 'AbuseIPDB',         type: 'api',   status: 'online' },
    { id: 'openphish',       name: 'OpenPhish',         type: 'osint', status: 'online' },
    { id: 'urlhaus',         name: 'URLHaus',           type: 'osint', status: 'offline' },
    { id: 'greynoise',       name: 'GreyNoise',         type: 'api',   status: 'online' },
    { id: 'the_hacker_news', name: 'The Hacker News',   type: 'rss',   status: 'online' },
    { id: 'bleepingcomputer',name: 'BleepingComputer',  type: 'rss',   status: 'online' },
    { id: 'krebs',           name: 'KrebsOnSecurity',   type: 'rss',   status: 'online' },
    { id: 'securityweek',    name: 'SecurityWeek',      type: 'rss',   status: 'online' },
    { id: 'dark_reading',    name: 'Dark Reading',      type: 'rss',   status: 'online' },
    { id: 'enisa',           name: 'ENISA',             type: 'rss',   status: 'online' },
    { id: 'uk_ncsc',         name: 'UK NCSC',           type: 'rss',   status: 'online' },
    { id: 'acsc',            name: 'ACSC Australia',    type: 'rss',   status: 'online' },
    { id: 'circl_cve',       name: 'CIRCL CVE',         type: 'api',   status: 'online' },
  ]

  for (const feed of feedSources) {
    await prisma.feedSourceStatus.upsert({
      where:  { id: feed.id },
      update: {},
      create: {
        id:              feed.id,
        name:            feed.name,
        type:            feed.type,
        status:          feed.status,
        articlesLast24h: Math.floor(Math.random() * 50),
        avgResponseMs:   Math.floor(Math.random() * 800 + 200),
        reliability:     feed.status === 'online' ? 95 + Math.floor(Math.random() * 5) : 0,
      },
    })
  }

  console.log(`✅ Created ${feedSources.length} feed source records`)

  // ── Sample Threat Articles ─────────────────────────────────────
  const sampleThreats = [
    {
      title:      'RansomHub Claims Attack on HDFC Bank Subsidiary — 450GB Data Exfiltrated',
      summary:    'Ransomware group RansomHub has claimed responsibility for an attack on an HDFC Bank subsidiary, alleging exfiltration of 450GB of sensitive financial data including customer records, transaction logs, and internal documents.',
      sourceUrl:  'https://example.com/ransomhub-hdfc',
      source:     'the_hacker_news' as FeedSource,
      country:    'IN',
      threatType: 'ransomware' as ThreatType,
      industry:   'banking' as Industry,
      severity:   'critical' as Severity,
      riskScore:  95,
      cveIds:     [],
      aiTags:     ['RansomHub', 'India', 'Banking', 'Data Exfiltration'],
      threatActor: 'RansomHub',
    },
    {
      title:      'APT41 Resumes Operations Targeting South Asian Telecom Providers',
      summary:    'Threat intelligence researchers have observed APT41 (Winnti Group) resuming cyberoperations with a focus on telecom infrastructure providers across South Asia, deploying new custom implants with improved C2 communication protocols.',
      sourceUrl:  'https://example.com/apt41-telecom',
      source:     'alienvault_otx' as FeedSource,
      country:    'IN',
      threatType: 'apt' as ThreatType,
      industry:   'telecom' as Industry,
      severity:   'high' as Severity,
      riskScore:  88,
      cveIds:     ['CVE-2025-0282'],
      aiTags:     ['APT41', 'Winnti', 'South Asia', 'Telecom'],
      threatActor: 'APT41',
    },
    {
      title:      '8.3 Million Indian Users\' Data Exposed on Dark Web — Food Delivery App Suspected',
      summary:    'A dataset containing personal information of approximately 8.3 million Indian users appeared on dark web forums, with analysis suggesting origin from a major food delivery platform. Data includes names, phone numbers, addresses, and order history.',
      sourceUrl:  'https://example.com/india-breach-food',
      source:     'the_hacker_news' as FeedSource,
      country:    'IN',
      threatType: 'data_breach' as ThreatType,
      industry:   'retail' as Industry,
      severity:   'high' as Severity,
      riskScore:  82,
      cveIds:     [],
      aiTags:     ['India', 'Data Breach', 'Dark Web', 'PII'],
    },
    {
      title:      'CERT-In Advisory: Aadhaar Phishing Campaign Targeting 40,000+ Indians',
      summary:    'CERT-In has issued advisory CI-2025-099 warning of an active phishing campaign using fake UIDAI Aadhaar verification portals. The campaign uses SMS-delivered links to harvest Aadhaar numbers and linked mobile OTPs.',
      sourceUrl:  'https://cert-in.org.in/advisory/CI-2025-099',
      source:     'cert_in' as FeedSource,
      country:    'IN',
      threatType: 'smishing' as ThreatType,
      industry:   'government' as Industry,
      severity:   'high' as Severity,
      riskScore:  78,
      cveIds:     [],
      aiTags:     ['CERT-In', 'Aadhaar', 'Phishing', 'India', 'Government'],
    },
  ]

  for (const threat of sampleThreats) {
    const hash = require('crypto')
      .createHash('md5')
      .update(`${threat.title}:${threat.source}`)
      .digest('hex')

    await prisma.threatArticle.upsert({
      where:  { contentHash: hash },
      update: {},
      create: {
        ...threat,
        publishedAt:      new Date(Date.now() - Math.random() * 24 * 3600000),
        sourceReputation: 90,
        iocRefs:          [],
        relatedDomains:   [],
        relatedIps:       [],
        moderationStatus: 'approved',
        isVerified:       true,
        contentHash:      hash,
        views:            Math.floor(Math.random() * 5000 + 500),
        upvoteCount:      Math.floor(Math.random() * 200 + 10),
      },
    })
  }

  console.log(`✅ Created ${sampleThreats.length} sample threat articles`)

  // ── Sample CVEs ────────────────────────────────────────────────
  const sampleCves = [
    {
      id:            'CVE-2025-21334',
      description:   'Windows Hyper-V NT Kernel Integration VSP Elevation of Privilege Vulnerability. An attacker who successfully exploited this vulnerability could gain SYSTEM privileges.',
      cvssScore:     9.8,
      severity:      'critical' as Severity,
      vendor:        'Microsoft',
      product:       'Windows',
      kevListed:     true,
      exploitPublic: true,
      indiaImpact:   true,
      publishedAt:   new Date('2025-01-14'),
      references:    ['https://msrc.microsoft.com/update-guide/vulnerability/CVE-2025-21334'],
      cweIds:        ['CWE-269'],
      affectedVersions: ['Windows 10', 'Windows 11', 'Windows Server 2019', 'Windows Server 2022'],
    },
    {
      id:            'CVE-2025-0282',
      description:   'Ivanti Connect Secure before version 22.7R2.5 allows a remote unauthenticated attacker to achieve remote code execution via a stack-based buffer overflow.',
      cvssScore:     9.0,
      severity:      'critical' as Severity,
      vendor:        'Ivanti',
      product:       'Connect Secure',
      kevListed:     true,
      exploitPublic: true,
      indiaImpact:   true,
      publishedAt:   new Date('2025-01-08'),
      references:    ['https://forums.ivanti.com/s/article/Security-Advisory-Ivanti-Connect-Secure-and-Policy-Secure-CVE-2025-0282-CVE-2025-0283'],
      cweIds:        ['CWE-121'],
      affectedVersions: ['Connect Secure < 22.7R2.5'],
    },
    {
      id:            'CVE-2025-3102',
      description:   'The SureTriggers: All-in-One Automation Platform plugin for WordPress is vulnerable to authentication bypass. An attacker can gain administrator access with no authentication required.',
      cvssScore:     8.1,
      severity:      'high' as Severity,
      vendor:        'OttoKit',
      product:       'SureTriggers WordPress Plugin',
      kevListed:     false,
      exploitPublic: true,
      indiaImpact:   false,
      publishedAt:   new Date('2025-04-10'),
      references:    ['https://www.wordfence.com/threat-intel/vulnerabilities/wordpress-plugins/suretriggers'],
      cweIds:        ['CWE-306'],
      affectedVersions: ['SureTriggers <= 1.0.78'],
    },
  ]

  for (const cve of sampleCves) {
    await prisma.cVEEntry.upsert({
      where:  { id: cve.id },
      update: {},
      create: { ...cve, cvssVector: '', patchAvailable: true },
    })
  }

  console.log(`✅ Created ${sampleCves.length} sample CVEs`)

  console.log('\n🚀 Database seeding complete!')
  console.log('──────────────────────────────────────')
  console.log('Admin login:    admin@cyberwatch.in / Admin@CyberWatch2025!')
  console.log('Mod login:      mod@cyberwatch.in   / Mod@CyberWatch2025!')
  console.log('──────────────────────────────────────')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
