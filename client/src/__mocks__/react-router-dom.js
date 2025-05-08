module.exports = {
    useNavigate: jest.fn(),
    useParams: jest.fn(() => ({ id: "123" })),
    Link: ({ children }) => children,
    // Add other hooks/components as needed
};