import React from 'react';
import ReactDOM from 'react-dom/client';
import Root from './Root.jsx';
import '../ui/index.css';
import '../ui/common/GlobalStyles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <Root />
    </React.StrictMode>,
);
