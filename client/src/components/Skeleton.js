// client/src/components/Skeleton.js
const Skeleton = ({ count = 1 }) => {
  return (
    <div className="skeleton-wrapper">
      {Array(count).fill(0).map((_, i) => (
        <div key={i} className="skeleton-item">
          <div className="skeleton-line"></div>
          <div className="skeleton-line short"></div>
        </div>
      ))}
    </div>
  );
};