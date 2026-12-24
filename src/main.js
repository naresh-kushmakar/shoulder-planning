import './styles.css';
import { ShoulderPlanningApp } from './app/ShoulderPlanningApp.js';

const app = new ShoulderPlanningApp(document.getElementById('viewport'));

if (import.meta.env.DEV) window.app = app; // handy for console debugging
