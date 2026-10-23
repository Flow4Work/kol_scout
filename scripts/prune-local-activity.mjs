import {pruneActivities} from '../lib/activity-store.mjs';
if(process.env.VERCEL==='1')throw Error('Use the authenticated daily cron for deployed logs.');
console.log('Expired local activities removed:',await pruneActivities());
