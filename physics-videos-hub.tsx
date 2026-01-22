import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, ExternalLink, Youtube, Star, Edit2, X } from 'lucide-react';

const PhysicsVideosHub = () => {
  const defaultCategories = [
    'קינמטיקה',
    'חוק ניוטון 1',
    'חוק ניוטון 2',
    'חוק ניוטון 3',
    'תנועה מעגלית',
    'מתקף ותנע',
    'עבודה ואנרגיה',
    'שימור תנע',
    'שימור אנרגיה',
    'תנועה הרמונית',
    'כבידה'
  ];

  const [categories, setCategories] = useState(defaultCategories);
  const [videos, setVideos] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('הכל');
  const [searchTerm, setSearchTerm] = useState('');
  const [newVideo, setNewVideo] = useState({
    title: '',
    url: '',
    category: '',
    description: ''
  });
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (categories.length > 0 && !newVideo.category) {
      setNewVideo(prev => ({ ...prev, category: categories[0] }));
    }
  }, [categories]);

  const loadData = async () => {
    try {
      // Load categories
      const catResult = await window.storage.get('categories');
      if (catResult) {
        setCategories(JSON.parse(catResult.value));
      }
    } catch (error) {
      console.log('טוען קטגוריות ברירת מחדל');
    }

    try {
      // Load videos
      const keys = await window.storage.list('video:');
      if (keys && keys.keys) {
        const loadedVideos = [];
        for (const key of keys.keys) {
          const result = await window.storage.get(key);
          if (result) {
            loadedVideos.push(JSON.parse(result.value));
          }
        }
        setVideos(loadedVideos);
      }
    } catch (error) {
      console.log('טוען נתונים ראשוניים');
    }
  };

  const saveCategories = async (cats) => {
    try {
      await window.storage.set('categories', JSON.stringify(cats));
    } catch (error) {
      console.error('שגיאה בשמירת קטגוריות:', error);
    }
  };

  const saveVideo = async (video) => {
    try {
      await window.storage.set(`video:${video.id}`, JSON.stringify(video));
    } catch (error) {
      console.error('שגיאה בשמירת הסרטון:', error);
    }
  };

  const deleteVideo = async (videoId) => {
    try {
      await window.storage.delete(`video:${videoId}`);
      setVideos(videos.filter(v => v.id !== videoId));
    } catch (error) {
      console.error('שגיאה במחיקת הסרטון:', error);
    }
  };

  const addCategory = () => {
    if (newCategoryName.trim() && !categories.includes(newCategoryName.trim())) {
      const updatedCategories = [...categories, newCategoryName.trim()];
      setCategories(updatedCategories);
      saveCategories(updatedCategories);
      setNewCategoryName('');
      setShowCategoryForm(false);
    }
  };

  const deleteCategory = (categoryName) => {
    if (confirm(`האם למחוק את הקטגוריה "${categoryName}"? סרטונים בקטגוריה זו לא יימחקו.`)) {
      const updatedCategories = categories.filter(c => c !== categoryName);
      setCategories(updatedCategories);
      saveCategories(updatedCategories);
      if (selectedCategory === categoryName) {
        setSelectedCategory('הכל');
      }
    }
  };

  const rateVideo = async (videoId, rating) => {
    const video = videos.find(v => v.id === videoId);
    if (!video) return;

    const ratings = video.ratings || [];
    ratings.push(rating);
    
    const updatedVideo = { ...video, ratings };
    const updatedVideos = videos.map(v => v.id === videoId ? updatedVideo : v);
    
    setVideos(updatedVideos);
    await saveVideo(updatedVideo);
  };

  const calculateAverageRating = (ratings) => {
    if (!ratings || ratings.length === 0) return 0;
    const sum = ratings.reduce((acc, r) => acc + r, 0);
    return (sum / ratings.length).toFixed(1);
  };

  const extractVideoId = (url) => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const handleAddVideo = () => {
    if (newVideo.title && newVideo.url && newVideo.category) {
      const video = {
        id: Date.now().toString(),
        ...newVideo,
        ratings: [],
        addedAt: new Date().toISOString()
      };
      
      saveVideo(video);
      setVideos([...videos, video]);
      setNewVideo({ title: '', url: '', category: categories[0] || '', description: '' });
      setShowAddForm(false);
    }
  };

  const filteredVideos = videos.filter(video => {
    const matchesCategory = selectedCategory === 'הכל' || video.category === selectedCategory;
    const matchesSearch = video.title.includes(searchTerm) || 
                         video.description.includes(searchTerm);
    return matchesCategory && matchesSearch;
  });

  const VideoCard = ({ video }) => {
    const videoId = extractVideoId(video.url);
    const thumbnailUrl = videoId 
      ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`
      : null;
    const avgRating = calculateAverageRating(video.ratings);
    const [showRating, setShowRating] = useState(false);

    return (
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
        {thumbnailUrl && (
          <div className="relative h-48 bg-gray-200">
            <img 
              src={thumbnailUrl} 
              alt={video.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-opacity flex items-center justify-center">
              <Youtube className="text-red-600" size={48} />
            </div>
          </div>
        )}
        <div className="p-4">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-bold text-lg text-gray-800 flex-1">{video.title}</h3>
            <button
              onClick={() => deleteVideo(video.id)}
              className="text-red-500 hover:text-red-700 mr-2"
            >
              <Trash2 size={18} />
            </button>
          </div>
          
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-block bg-blue-100 text-blue-800 text-sm px-3 py-1 rounded-full">
              {video.category}
            </span>
            <div className="flex items-center gap-1">
              <Star className="text-yellow-500 fill-yellow-500" size={16} />
              <span className="text-sm font-medium">
                {avgRating > 0 ? `${avgRating} (${video.ratings?.length || 0})` : 'אין דירוגים'}
              </span>
            </div>
          </div>

          {video.description && (
            <p className="text-gray-600 text-sm mb-3">{video.description}</p>
          )}

          <div className="flex gap-2">
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center text-blue-600 hover:text-blue-800 text-sm font-medium border border-blue-600 rounded px-3 py-2 hover:bg-blue-50 transition-colors"
            >
              צפה בסרטון <ExternalLink size={16} className="mr-1" />
            </a>
            <button
              onClick={() => setShowRating(!showRating)}
              className="inline-flex items-center justify-center text-yellow-600 hover:text-yellow-700 text-sm font-medium border border-yellow-600 rounded px-3 py-2 hover:bg-yellow-50 transition-colors"
            >
              <Star size={16} className="ml-1" />
              דרג
            </button>
          </div>

          {showRating && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700 mb-2">בחר דירוג:</p>
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map(rating => (
                  <button
                    key={rating}
                    onClick={() => {
                      rateVideo(video.id, rating);
                      setShowRating(false);
                    }}
                    className="hover:scale-110 transition-transform"
                  >
                    <Star 
                      size={28} 
                      className="text-yellow-500 hover:fill-yellow-500"
                      fill={rating <= 3 ? 'currentColor' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">🔬 מרכז סרטוני פיזיקה</h1>
          <p className="text-gray-600">ריכוז סרטונים שיתופי עם דירוגים לתלמידי תיכון</p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="חיפוש סרטונים..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-10 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={() => setShowCategoryForm(!showCategoryForm)}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Edit2 size={20} />
              נהל קטגוריות
            </button>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Plus size={20} />
              הוסף סרטון
            </button>
          </div>

          {/* Category Management */}
          {showCategoryForm && (
            <div className="mb-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
              <h3 className="font-bold text-lg mb-3">ניהול קטגוריות</h3>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="שם קטגוריה חדשה"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addCategory()}
                  className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  onClick={addCategory}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  הוסף
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <div key={cat} className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-purple-300">
                    <span className="text-sm">{cat}</span>
                    <button
                      onClick={() => deleteCategory(cat)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('הכל')}
              className={`px-4 py-2 rounded-full transition-colors ${
                selectedCategory === 'הכל'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              הכל ({videos.length})
            </button>
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full transition-colors ${
                  selectedCategory === category
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {category} ({videos.filter(v => v.category === category).length})
              </button>
            ))}
          </div>
        </div>

        {/* Add Video Form */}
        {showAddForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-2xl font-bold mb-4 text-gray-800">הוסף סרטון חדש</h2>
            <div className="grid gap-4">
              <input
                type="text"
                placeholder="כותרת הסרטון"
                value={newVideo.title}
                onChange={(e) => setNewVideo({...newVideo, title: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="url"
                placeholder="קישור לסרטון (YouTube)"
                value={newVideo.url}
                onChange={(e) => setNewVideo({...newVideo, url: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <select
                value={newVideo.category}
                onChange={(e) => setNewVideo({...newVideo, category: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <textarea
                placeholder="תיאור קצר (אופציונלי)"
                value={newVideo.description}
                onChange={(e) => setNewVideo({...newVideo, description: e.target.value})}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="3"
              />
              <div className="flex gap-3">
                <button
                  onClick={handleAddVideo}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors"
                >
                  שמור סרטון
                </button>
                <button
                  onClick={() => setShowAddForm(false)}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-3 rounded-lg font-medium transition-colors"
                >
                  ביטול
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Videos Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.length > 0 ? (
            filteredVideos.map(video => (
              <VideoCard key={video.id} video={video} />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">
                {videos.length === 0 
                  ? 'אין עדיין סרטונים. הוסף את הראשון!' 
                  : 'לא נמצאו סרטונים מתאימים'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PhysicsVideosHub;