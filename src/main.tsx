import React from 'react';
import {createRoot} from 'react-dom/client';
import Home from './Home';
import RatingSurvey from './RatingSurvey';
import './style.css';
createRoot(document.getElementById('root')!).render(new URLSearchParams(location.search).get('view') === 'visual' ? <Home/> : <RatingSurvey/>);
