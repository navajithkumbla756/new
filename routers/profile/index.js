const express = require('express');
const auth = require('../../libs/auth');
const User = require('../../models/user');
const follow = require('../../models/follow');

const router = express.Router();

router.get('/', auth.isLoggedIn, (req, res) => {
    return res.json({ user: req.user });
});

router.put('/', auth.isLoggedIn, async (req, res) => {
    try {
        const { fullName, username, email } = req.body;

        // Update only the fields provided in the request body
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { fullName, username, email } },
            { new: true, runValidators: true }
        ).select('fullName username email');

        return res.json({
            message: 'Profile updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error("Update Error:", error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});
router.post('/follow', auth.isLoggedIn, async (req, res) => {
    try {
        const { followingTo } = req.body;

        // Check if followingTo exists
        if (!followingTo) {
            return res.status(400).json({
                message: 'followingTo is required'
            });
        }

        // Prevent user from following themselves
        if (followingTo == req.user._id) {
            return res.status(400).json({
                message: 'You cannot follow yourself'
            });
        }

        // Check already following
        const checkFollow = await follow.findOne({
            followingBy: req.user._id,
            followingTo: followingTo
        });

        if (checkFollow) {
            return res.status(400).json({
                message: 'Already following this user'
            });
        }

        // Create follow
        const newFollow = await follow.create({
            followingBy: req.user._id,
            followingTo: followingTo
        });

        return res.status(201).json({
            message: 'Followed successfully',
            data: newFollow
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: 'Internal Server Error',
            error: error.message
        });
    }

});
router.get('/list/following', auth.isLoggedIn, async (req, res) => {
    try {

        const following = await follow.find({
            followingBy: req.user._id
        }).populate('followingTo', 'fullName username email');

        return res.status(200).json({
            message: 'Following list fetched successfully',
            following
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            message: 'Internal Server Error',
            error: error.message
        });
    }
});


module.exports = router;